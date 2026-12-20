import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { OrdersService } from './orders.service.js';

const TICK_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_EXPIRY_HOURS = 24;

export function unpaidExpiryHours(): number {
  const configured = Number(process.env.UNPAID_ORDER_EXPIRY_HOURS);
  return Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_EXPIRY_HOURS;
}

@Injectable()
export class OrderExpiryScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderExpiryScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly ordersService: OrdersService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || process.env.ORDER_EXPIRY_ENABLED === 'false') {
      return;
    }
    this.timer = setInterval(() => void this.tick(), TICK_INTERVAL_MS);
    this.timer.unref?.();
    void this.tick();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async tick(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - unpaidExpiryHours() * 60 * 60 * 1000);
    try {
      const cancelled = await this.ordersService.expireUnpaidOrders(cutoff);
      if (cancelled > 0) {
        this.logger.log(`${cancelled} pesanan UNPAID otomatis dibatalkan karena melewati batas waktu`);
      }
      return cancelled;
    } catch (error) {
      this.logger.warn(
        `Auto-cancel pesanan UNPAID gagal: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 0;
    }
  }
}
