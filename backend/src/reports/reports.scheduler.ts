import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ReportsService } from './reports.service.js';

const TICK_INTERVAL_MS = 10 * 60 * 1000;

export function weeklyReportWeekKey(now: Date): string | null {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  if (get('weekday') !== 'Mon') return null;
  const hour = Number(get('hour'));
  const minute = Number(get('minute'));
  if (hour !== 8 || minute >= 20) return null;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

@Injectable()
export class ReportsScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReportsScheduler.name);
  private timer: NodeJS.Timeout | null = null;
  private lastSentWeekKey: string | null = null;

  constructor(private readonly reportsService: ReportsService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || process.env.WEEKLY_REPORT_ENABLED === 'false') {
      return;
    }
    this.timer = setInterval(() => void this.tick(), TICK_INTERVAL_MS);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async tick(now: Date = new Date()): Promise<void> {
    const weekKey = weeklyReportWeekKey(now);
    if (!weekKey || this.lastSentWeekKey === weekKey) return;
    this.lastSentWeekKey = weekKey;
    try {
      const sent = await this.reportsService.sendWeeklySummaries(now);
      this.logger.log(`Ringkasan penjualan mingguan dikirim ke ${sent} seller`);
    } catch (error) {
      this.lastSentWeekKey = null;
      this.logger.warn(
        `Pengiriman ringkasan mingguan gagal: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
