import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module';
import { ProductsController, SellerProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [UploadsModule],
  controllers: [ProductsController, SellerProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
