import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { JoinConfig } from '../api/client';

interface JitsiApi {
  addListener: (event: string, cb: () => void) => void;
  executeCommand: (command: string, ...args: unknown[]) => void;
  dispose: () => void;
}

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (domain: string, options: Record<string, unknown>) => JitsiApi;
  }
}

/** Boutons autorisés pour un élève : pas de « couper tous », pas de sécurité, pas de panneau de modération. */
const STUDENT_BUTTONS = ['microphone', 'camera', 'chat', 'raisehand', 'tileview', 'fullscreen', 'settings', 'hangup'];

interface Props {
  config: JoinConfig;
  onClose: () => void;
  /** true pour l'enseignant : il peut couper micros et caméras des élèves. */
  moderator?: boolean;
}

/** Salle vidéo : intégrée (JaaS) ou simple lien (mode test). */
export function LiveRoom({ config, onClose, moderator = false }: Props) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<JitsiApi | null>(null);
  // Le parent peut passer une nouvelle fonction à chaque rendu : on la garde en ref
  // pour ne pas recréer (et recharger) la visio à chaque frappe dans un formulaire.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (config.mode !== 'jaas' || !config.scriptUrl) return;
    let cancelled = false;
    const script = document.createElement('script');
    script.src = config.scriptUrl;
    script.async = true;
    script.onload = () => {
      if (cancelled || !box.current || !window.JitsiMeetExternalAPI) return;
      const j = new window.JitsiMeetExternalAPI(config.domain!, {
        roomName: config.roomName,
        jwt: config.jwt,
        parentNode: box.current,
        width: '100%',
        height: '640px',
        lang: document.documentElement.lang,
        userInfo: { displayName: config.displayName },
        configOverwrite: {
          prejoinPageEnabled: false,
          // Élève : ne peut couper ni micro ni caméra des autres (le serveur l'interdit aussi : il n'est pas modérateur).
          ...(moderator ? {} : { disableRemoteMute: true, toolbarButtons: STUDENT_BUTTONS }),
        },
      });
      j.addListener('readyToClose', () => closeRef.current());
      api.current = j;
    };
    document.body.appendChild(script);
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
      script.remove();
    };
  }, [config, moderator]);

  const muteAll = (media: 'audio' | 'video') => api.current?.executeCommand('muteEveryone', media);

  const toggleLock = () => {
    const next = !locked;
    api.current?.executeCommand('toggleModeration', next, 'audio');
    api.current?.executeCommand('toggleModeration', next, 'video');
    setLocked(next);
  };

  if (config.mode === 'link') {
    return (
      <div className="card wide">
        <p className="muted">{t('live.linkHint')}</p>
        {moderator && <p className="error">{t('live.linkWarning')}</p>}
        <a className="btn btn-primary" href={config.url} target="_blank" rel="noreferrer">{t('live.openLink')}</a>
      </div>
    );
  }

  return (
    <>
      {moderator && (
        <div className="row-gap controls">
          <button className="btn" onClick={() => muteAll('audio')}>{t('live.muteAllAudio')}</button>
          <button className="btn" onClick={() => muteAll('video')}>{t('live.muteAllVideo')}</button>
          <button className={`btn ${locked ? 'btn-primary' : ''}`} onClick={toggleLock}>
            {locked ? t('live.unlock') : t('live.lock')}
          </button>
        </div>
      )}
      <div ref={box} className="room" />
    </>
  );
}
