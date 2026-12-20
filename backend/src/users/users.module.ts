import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module.js';
import { SellerProfileController } from './seller-profile.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [UploadsModule],
  controllers: [SellerProfileController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
