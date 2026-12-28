import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream } from 'fs';
import { copyFile, mkdir, rm, stat, unlink } from 'fs/promises';
import { dirname, join, resolve } from 'path';

export type Download =
  | { kind: 'file'; path: string }
  | { kind: 'redirect'; url: string };

interface Driver {
  /** Déplace le fichier temporaire vers le stockage (le supprime en cas de succès). */
  save(tmpPath: string, key: string, mime: string): Promise<void>;
  remove(key: string): Promise<void>;
  download(key: string, name: string, mime: string, inline: boolean): Promise<Download>;
}

class LocalDriver implements Driver {
  constructor(private readonly dir: string) {}

  async save(tmpPath: string, key: string) {
    const dest = join(this.dir, key);
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(tmpPath, dest);
    await unlink(tmpPath).catch(() => undefined);
  }

  async remove(key: string) {
    await rm(join(this.dir, key), { force: true });
  }

  async download(key: string): Promise<Download> {
    return { kind: 'file', path: resolve(this.dir, key) };
  }
}

/** Compatible S3 : Supabase Storage, Cloudflare R2, AWS S3, MinIO... */
class S3Driver implements Driver {
  private readonly client: S3Client;
  constructor(private readonly bucket: string, cfg: ConfigService) {
    this.client = new S3Client({
      region: cfg.get<string>('S3_REGION', 'auto'),
      endpoint: cfg.get<string>('S3_ENDPOINT'),
      forcePathStyle: true,
      credentials: {
        accessKeyId: cfg.getOrThrow<string>('S3_ACCESS_KEY'),
        secretAccessKey: cfg.getOrThrow<string>('S3_SECRET_KEY'),
      },
    });
  }

  async save(tmpPath: string, key: string, mime: string) {
    const { size } = await stat(tmpPath);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: createReadStream(tmpPath),
        ContentLength: size,
        ContentType: mime,
      }),
    );
    await unlink(tmpPath).catch(() => undefined);
  }

  async remove(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async download(key: string, name: string, mime: string, inline: boolean): Promise<Download> {
    const url = await getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentType: mime,
        ResponseContentDisposition: `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}`,
      }),
      { expiresIn: 300 },
    );
    return { kind: 'redirect', url };
  }
}

@Injectable()
export class StorageService implements Driver {
  private readonly log = new Logger('Storage');
  private readonly driver: Driver;

  constructor(cfg: ConfigService) {
    if (cfg.get('STORAGE_DRIVER', 'local') === 's3') {
      this.driver = new S3Driver(cfg.getOrThrow<string>('S3_BUCKET'), cfg);
      this.log.log('Stockage : S3');
    } else {
      this.driver = new LocalDriver(cfg.get<string>('UPLOAD_DIR', './uploads'));
      this.log.log('Stockage : disque local');
    }
  }

  save(tmpPath: string, key: string, mime: string) {
    return this.driver.save(tmpPath, key, mime);
  }
  remove(key: string) {
    return this.driver.remove(key);
  }
  download(key: string, name: string, mime: string, inline: boolean) {
    return this.driver.download(key, name, mime, inline);
  }
}
