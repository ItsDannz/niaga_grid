import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module';
import { SellerProfileController } from './seller-profile.controller';
import { UsersService } from './users.service';

@Module({
  imports: [UploadsModule],
  controllers: [SellerProfileController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
