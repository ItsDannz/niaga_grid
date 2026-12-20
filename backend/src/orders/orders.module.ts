import { Module } from '@nestjs/common';
import { ShippingModule } from '../shipping/shipping.module';
import { InventoryModule } from '../inventory/inventory.module';
import { MailModule } from '../mail/mail.module';
import { OrderExpiryScheduler } from './order-expiry.scheduler';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { SellerOrdersController } from './seller-orders.controller';

@Module({
  imports: [MailModule, InventoryModule, ShippingModule],
  controllers: [OrdersController, SellerOrdersController],
  providers: [OrdersService, OrderExpiryScheduler],
})
export class OrdersModule {}
