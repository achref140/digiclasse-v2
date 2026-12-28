import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '../users/user.entity';

export interface JoinConfig {
  /** 'jaas' : salle intégrée dans la page (recommandé). 'link' : ouverture d'un lien meet.jit.si. */
  mode: 'jaas' | 'link';
  displayName: string;
  domain?: string;
  scriptUrl?: string;
  roomName?: string;
  jwt?: string;
  url?: string;
}

/**
 * Prépare l'accès à la salle vidéo.
 * - JITSI_MODE=jaas : Jitsi as a Service (8x8). Le serveur signe un JWT RS256 : seul l'enseignant
 *   propriétaire est modérateur, et le jeton n'est valable que pour la salle de la séance.
 * - JITSI_MODE=link (défaut) : simple lien meet.jit.si, utile pour tester sans compte.
 */
@Injectable()
export class JitsiService {
  private readonly log = new Logger('Jitsi');
  private readonly mode: 'jaas' | 'link';
  private appId = '';
  private keyId = '';
  private privateKey = '';

  constructor(
    cfg: ConfigService,
    private readonly jwt: JwtService,
  ) {
    this.mode = cfg.get('JITSI_MODE', 'link') === 'jaas' ? 'jaas' : 'link';
    if (this.mode === 'jaas') {
      this.appId = cfg.getOrThrow<string>('JAAS_APP_ID');
      this.keyId = cfg.getOrThrow<string>('JAAS_KEY_ID');
      const b64 = cfg.get<string>('JAAS_PRIVATE_KEY_B64');
      this.privateKey = b64
        ? Buffer.from(b64, 'base64').toString('utf8')
        : cfg.getOrThrow<string>('JAAS_PRIVATE_KEY').replace(/\\n/g, '\n');
      if (!this.privateKey.includes('PRIVATE KEY')) {
        throw new Error('JAAS_PRIVATE_KEY_B64 / JAAS_PRIVATE_KEY invalide (clé privée PEM attendue).');
      }
      this.log.log('Visio : JaaS (JWT)');
    } else {
      this.log.warn('Visio : mode "link" (meet.jit.si). Configurez JITSI_MODE=jaas pour une salle intégrée et sécurisée.');
    }
  }

  async join(room: string, user: User, moderator: boolean): Promise<JoinConfig> {
    const displayName = user.fullName;
    if (this.mode === 'link') {
      return {
        mode: 'link',
        displayName,
        url: `https://meet.jit.si/${room}#userInfo.displayName=${encodeURIComponent(JSON.stringify(displayName))}`,
      };
    }
    const now = Math.floor(Date.now() / 1000);
    const token = await this.jwt.signAsync(
      {
        aud: 'jitsi',
        iss: 'chat',
        sub: this.appId,
        room,
        nbf: now - 10,
        context: {
          user: {
            id: user.id,
            name: displayName,
            avatar: '',
            email: user.email ?? '',
            moderator: moderator ? 'true' : 'false',
          },
          features: {
            livestreaming: false,
            recording: false,
            transcription: false,
            'file-upload': false,
            'outbound-call': false,
            'inbound-call': false,
            'sip-inbound-call': false,
            'sip-outbound-call': false,
            'list-visitors': false,
            'send-groupchat': true,
            'create-polls': true,
          },
        },
      },
      { algorithm: 'RS256', privateKey: this.privateKey, keyid: this.keyId, expiresIn: '3h' },
    );
    return {
      mode: 'jaas',
      displayName,
      domain: '8x8.vc',
      scriptUrl: `https://8x8.vc/${this.appId}/external_api.js`,
      roomName: `${this.appId}/${room}`,
      jwt: token,
    };
  }
}
