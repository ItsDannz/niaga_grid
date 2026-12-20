import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { randomBytes } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { diskStorage } from 'multer';

export function uploadDir(): string {
  const configured = process.env.UPLOAD_DIR?.trim() || 'uploads';
  return configured.startsWith('/') ? configured : resolve(process.cwd(), configured);
}

export function maxUploadBytes(): number {
  return (Number(process.env.MAX_UPLOAD_MB) || 5) * 1024 * 1024;
}

export function maxImagesPerProduct(): number {
  return Number(process.env.MAX_IMAGES_PER_PRODUCT) || 5;
}

export function createImageMulterOptions(): MulterOptions {
  return {
    storage: diskStorage({
      destination: (_req, _file, callback) => {
        const directory = uploadDir();
        mkdir(directory, { recursive: true })
          .then(() => callback(null, directory))
          .catch((error: Error) => callback(error, directory));
      },
      // Ekstensi final ditentukan setelah magic bytes divalidasi, jadi file
      // sementara ditulis tanpa ekstensi gambar.
      filename: (_req, _file, callback) => callback(null, `${randomBytes(16).toString('hex')}.tmp`),
    }),
    limits: { fileSize: maxUploadBytes(), files: 1 },
    fileFilter: (_req, file, callback) => {
      if (!file.mimetype.startsWith('image/')) {
        callback(new BadRequestException('Tipe file tidak didukung'), false);
        return;
      }
      callback(null, true);
    },
  };
}
