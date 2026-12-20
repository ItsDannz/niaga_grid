import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module.js';
import { ProductsController, SellerProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [UploadsModule],
  controllers: [ProductsController, SellerProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
