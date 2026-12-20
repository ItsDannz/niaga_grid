import { Module } from '@nestjs/common';
import { ShippingModule } from '../shipping/shipping.module.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { MailModule } from '../mail/mail.module.js';
import { OrderExpiryScheduler } from './order-expiry.scheduler.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { SellerOrdersController } from './seller-orders.controller.js';

@Module({
  imports: [MailModule, InventoryModule, ShippingModule],
  controllers: [OrdersController, SellerOrdersController],
  providers: [OrdersService, OrderExpiryScheduler],
})
export class OrdersModule {}
