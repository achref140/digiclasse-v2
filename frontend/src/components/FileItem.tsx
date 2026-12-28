import { ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, API_URL, CourseFile } from '../api/client';
import { Icon } from './Icon';

const emojiFor = (mime: string) =>
  mime.includes('pdf') ? '📄' : mime.startsWith('video/') ? '🎬' : mime.startsWith('image/') ? '🖼️' : mime.startsWith('audio/') ? '🎧' : '📎';

/** Affiche un fichier de cours (lecteur vidéo/audio, image, PDF/Office en lien) via un lien temporaire. */
export function FileItem({ file, actions }: { file: CourseFile; actions?: ReactNode }) {
  const { t } = useTranslation();
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ url: string }>(`/files/${file.id}/link`)
      .then((r) => alive && setUrl(`${API_URL}${r.url}`))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [file.id]);

  const kb = file.size / 1024;
  const size = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.ceil(kb)} KB`;
  const isOffice = file.mimeType.startsWith('application/') && !file.mimeType.includes('pdf');

  return (
    <div className="file">
      <div className="file-row">
        <div className="item-main">
          <span className="file-ico" aria-hidden="true">{emojiFor(file.mimeType)}</span>
          <div>
            <div className="file-name"><bdi>{file.name}</bdi></div>
            <div className="muted small">{size}</div>
          </div>
        </div>
        <span className="actions">
          {url && (
            <a className="btn btn-sm" href={url} target="_blank" rel="noreferrer">
              <Icon name={isOffice ? 'upload' : 'play'} size={14} className={isOffice ? 'flip-v' : ''} />
              {isOffice ? t('courses.download') : t('courses.open')}
            </a>
          )}
          {actions}
        </span>
      </div>
      {url && file.mimeType.startsWith('video/') && <video controls preload="metadata" src={url} />}
      {url && file.mimeType.startsWith('audio/') && <audio controls src={url} />}
      {url && file.mimeType.startsWith('image/') && <img src={url} alt={file.name} />}
    </div>
  );
}
