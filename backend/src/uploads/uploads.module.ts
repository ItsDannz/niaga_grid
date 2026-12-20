import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { createImageMulterOptions } from './upload-options.js';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';

@Module({
  imports: [MulterModule.registerAsync({ useFactory: createImageMulterOptions })],
  controllers: [UploadsController],
  providers: [UploadsService],
  exports: [UploadsService],
})
export class UploadsModule {}
