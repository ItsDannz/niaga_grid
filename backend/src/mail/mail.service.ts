import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';
import {
  MailLowStockProduct,
  MailOrder,
  MailSellerOrder,
  MailWeeklySummary,
  lowStockTemplate,
  orderCancellationTemplate,
  orderConfirmationTemplate,
  orderStatusTemplate,
  sellerNewOrderTemplate,
  weeklySalesSummaryTemplate,
} from './mail.templates.js';

@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  async sendOrderConfirmation(to: string, order: MailOrder): Promise<void> {
    await this.send(to, `Konfirmasi Pesanan ${order.orderNumber}`, orderConfirmationTemplate(order));
  }

  async sendOrderCancellation(to: string, order: MailOrder): Promise<void> {
    await this.send(to, `Pesanan ${order.orderNumber} Dibatalkan`, orderCancellationTemplate(order));
  }

  async sendOrderStatusUpdate(to: string, order: MailOrder & { status: string }): Promise<void> {
    await this.send(
      to,
      `Status Pesanan ${order.orderNumber}: ${order.status}`,
      orderStatusTemplate(order),
    );
  }

  async sendNewOrderToSeller(to: string, order: MailSellerOrder): Promise<void> {
    await this.send(to, `Pesanan Baru ${order.orderNumber}`, sellerNewOrderTemplate(order));
  }

  async sendLowStockAlert(to: string, product: MailLowStockProduct): Promise<void> {
    await this.send(to, `Stok Menipis: ${product.name}`, lowStockTemplate(product));
  }

  async sendWeeklySalesSummary(to: string, summary: MailWeeklySummary): Promise<void> {
    await this.send(
      to,
      `Ringkasan Penjualan Mingguan — ${summary.periodLabel}`,
      weeklySalesSummaryTemplate(summary),
    );
  }

  async onModuleDestroy(): Promise<void> {
    this.transporter?.close();
    this.transporter = null;
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    const transporter = this.getTransporter();
    if (!transporter) {
      return;
    }
    try {
      await transporter.sendMail({
        from: {
          address: this.config.getOrThrow<string>('MAIL_FROM'),
          name: this.config.getOrThrow<string>('MAIL_FROM_NAME'),
        },
        to,
        subject,
        html,
      });
    } catch (error) {
      this.logger.warn(
        `Gagal mengirim email "${subject}" ke ${to}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private getTransporter(): Transporter | null {
    if (process.env.NODE_ENV === 'test') {
      return null;
    }
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: this.config.getOrThrow<string>('MAIL_HOST'),
        port: this.config.getOrThrow<number>('MAIL_PORT'),
        secure: false,
      });
    }
    return this.transporter;
  }
}
