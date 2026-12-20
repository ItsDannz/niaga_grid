import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { createImageMulterOptions } from './upload-options';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

@Module({
  imports: [MulterModule.registerAsync({ useFactory: createImageMulterOptions })],
  controllers: [UploadsController],
  providers: [UploadsService],
  exports: [UploadsService],
})
export class UploadsModule {}
