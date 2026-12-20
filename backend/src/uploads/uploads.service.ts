import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { readFile, rename, stat, unlink } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import { extensionFor, sniffImageType } from './magic-bytes.js';
import { ProductImageDto, toProductImageDto } from './product-image.mapper.js';
import { maxImagesPerProduct, maxUploadBytes, uploadDir } from './upload-options.js';

const SAFE_FILENAME = /^[a-f0-9]+\.(jpeg|jpg|png|webp)$/;

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async addImage(
    productId: string,
    sellerId: string,
    file: Express.Multer.File | undefined,
  ): Promise<ProductImageDto> {
    if (!file) {
      throw new BadRequestException('File gambar wajib diunggah');
    }

    let storedFilename: string | null = null;
    try {
      if (file.size > maxUploadBytes()) {
        throw new BadRequestException('Ukuran file melebihi batas');
      }
      await this.assertProductOwner(productId, sellerId);

      const imageCount = await this.prisma.productImage.count({ where: { productId } });
      if (imageCount >= maxImagesPerProduct()) {
        throw new BadRequestException(
          `Maksimal ${maxImagesPerProduct()} gambar per produk`,
        );
      }

      const type = sniffImageType(await readFile(file.path));
      if (!type) {
        throw new BadRequestException('Tipe file tidak didukung');
      }

      storedFilename = `${parse(file.path).name}.${extensionFor(type)}`;
      await rename(file.path, join(uploadDir(), storedFilename));

      const lastImage = await this.prisma.productImage.findFirst({
        where: { productId },
        orderBy: { order: 'desc' },
        select: { order: true },
      });
      const image = await this.prisma.productImage.create({
        data: {
          productId,
          path: storedFilename,
          alt: '',
          order: (lastImage?.order ?? -1) + 1,
        },
      });
      return toProductImageDto(image);
    } catch (error) {
      await this.discardFile(file.path);
      if (storedFilename) {
        await this.discardFile(join(uploadDir(), storedFilename));
      }
      throw error;
    }
  }

  // Simpan satu gambar mandiri (mis. avatar seller) tanpa membuat record ProductImage.
  async saveStandaloneImage(file: Express.Multer.File | undefined): Promise<string> {
    if (!file) {
      throw new BadRequestException('File gambar wajib diunggah');
    }
    let storedFilename: string | null = null;
    try {
      if (file.size > maxUploadBytes()) {
        throw new BadRequestException('Ukuran file melebihi batas');
      }
      const type = sniffImageType(await readFile(file.path));
      if (!type) {
        throw new BadRequestException('Tipe file tidak didukung');
      }
      storedFilename = `${parse(file.path).name}.${extensionFor(type)}`;
      await rename(file.path, join(uploadDir(), storedFilename));
      return storedFilename;
    } catch (error) {
      await this.discardFile(file.path);
      if (storedFilename) {
        await this.discardFile(join(uploadDir(), storedFilename));
      }
      throw error;
    }
  }

  async removeStoredFile(filename: string): Promise<void> {
    if (SAFE_FILENAME.test(filename)) {
      await this.removeFile(filename);
    }
  }

  async deleteImage(
    productId: string,
    sellerId: string,
    imageId: string,
  ): Promise<{ message: string }> {
    await this.assertProductOwner(productId, sellerId);

    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
    if (!image) {
      throw new NotFoundException('Gambar tidak ditemukan');
    }

    await this.prisma.productImage.delete({ where: { id: image.id } });
    await this.removeFile(image.path);
    return { message: 'Gambar dihapus' };
  }

  async removeProductFiles(paths: string[]): Promise<void> {
    await Promise.all(paths.map((path) => this.removeFile(path)));
  }

  // Dipakai hanya lewat GET /api/uploads/:filename; nama file dibatasi agar
  // parameter rute tidak bisa dipakai keluar dari direktori upload.
  async resolvePublicFile(filename: string): Promise<string> {
    if (!SAFE_FILENAME.test(filename)) {
      throw new NotFoundException('File tidak ditemukan');
    }
    const absolutePath = join(uploadDir(), filename);
    try {
      const info = await stat(absolutePath);
      if (!info.isFile()) {
        throw new NotFoundException('File tidak ditemukan');
      }
    } catch {
      throw new NotFoundException('File tidak ditemukan');
    }
    return absolutePath;
  }

  private async assertProductOwner(productId: string, sellerId: string): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true },
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Anda bukan pemilik produk ini');
    }
  }

  private async removeFile(path: string): Promise<void> {
    await this.discardFile(join(uploadDir(), path));
  }

  private async discardFile(absolutePath: string): Promise<void> {
    try {
      await unlink(absolutePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn(`Gagal menghapus file upload: ${absolutePath}`);
      }
    }
  }
}
