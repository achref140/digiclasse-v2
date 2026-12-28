import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { tmpdir } from 'os';

/** Pas de SVG ni de HTML : ils pourraient exécuter du script quand on les ouvre. */
export const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/mp4',
  'audio/webm',
  'audio/ogg',
  'application/msword',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

/** Affichables directement dans le navigateur ; le reste est proposé en téléchargement. */
export const isInline = (mime: string) =>
  mime === 'application/pdf' ||
  mime.startsWith('image/') ||
  mime.startsWith('video/') ||
  mime.startsWith('audio/');

export const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 100);

export const uploadOptions = {
  storage: diskStorage({ destination: tmpdir() }),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (
    _req: unknown,
    file: { mimetype: string },
    cb: (err: Error | null, accept: boolean) => void,
  ) =>
    ALLOWED_MIME.has(file.mimetype)
      ? cb(null, true)
      : cb(new BadRequestException({ code: 'FILE_TYPE' }), false),
};
