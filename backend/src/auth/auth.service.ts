import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PublicUser, toPublicUser, User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

// Hash factice pour garder un temps de réponse similaire si l'utilisateur n'existe pas.
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const user = await this.users.create({
      role: dto.role,
      fullName: dto.fullName,
      email: dto.email,
      password: dto.password,
    });
    return this.issue(user); // connecté directement après l'inscription
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findForLogin(dto.identifier);
    const ok = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    }
    return this.issue(user);
  }

  private async issue(user: User): Promise<AuthResult> {
    const token = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  }
}
