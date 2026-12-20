import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { Role } from '../generated/prisma/client.js';
import { ProductImageDto } from './product-image.mapper.js';
import { UploadsService } from './uploads.service.js';

@Controller()
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('products/:id/images')
  @Roles(Role.SELLER)
  @UseInterceptors(FileInterceptor('image'))
  async upload(
    @Param('id') id: string,
    @CurrentUser() user: JwtAuthPayload,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<ProductImageDto> {
    return this.uploadsService.addImage(id, user.userId, file);
  }

  @Delete('products/:id/images/:imageId')
  @Roles(Role.SELLER)
  async remove(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: JwtAuthPayload,
  ): Promise<{ message: string }> {
    return this.uploadsService.deleteImage(id, user.userId, imageId);
  }

  @Public()
  @Get('uploads/:filename')
  async serve(@Param('filename') filename: string, @Res() res: Response): Promise<void> {
    const filePath = await this.uploadsService.resolvePublicFile(filename);
    res.sendFile(filePath);
  }
}
