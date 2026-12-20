import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export type UserVoucherStatus = 'AVAILABLE' | 'USED' | 'EXPIRED';
export type VoucherScopeValue = 'SHIPPING' | 'PRODUCT';

export interface UserVoucherView {
  id: string;
  code: string;
  title: string;
  description: string | null;
  scope: VoucherScopeValue;
  discountAmount: number;
  claimedAt: string;
  expiresAt: string;
  usedAt: string | null;
  status: UserVoucherStatus;
}

export interface DailyVoucherInfo {
  code: string;
  title: string;
  description: string | null;
  scope: VoucherScopeValue;
  discountAmount: number;
  claimedToday: boolean;
  expiresAt: string;
}

export interface VouchersResponse {
  daily: DailyVoucherInfo | null;
  vouchers: UserVoucherView[];
}

function jakartaDayBounds(now: Date): { start: Date; end: Date } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  const startMs = Date.UTC(year, month - 1, day) - 7 * 60 * 60 * 1000;
  return { start: new Date(startMs), end: new Date(startMs + 24 * 60 * 60 * 1000 - 1) };
}

@Injectable()
export class VouchersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMine(userId: string): Promise<VouchersResponse> {
    const now = new Date();
    const { start, end } = jakartaDayBounds(now);
    const [dailyDefinition, claimedTodayCount, rows] = await Promise.all([
      this.prisma.voucherDefinition.findFirst({
        where: { isDaily: true, isActive: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.userVoucher.count({
        where: {
          userId,
          voucher: { isDaily: true },
          claimedAt: { gte: start, lte: end },
        },
      }),
      this.prisma.userVoucher.findMany({
        where: { userId },
        include: { voucher: true },
        orderBy: { claimedAt: 'desc' },
      }),
    ]);

    return {
      daily: dailyDefinition
        ? {
            code: dailyDefinition.code,
            title: dailyDefinition.title,
            description: dailyDefinition.description,
            scope: dailyDefinition.scope,
            discountAmount: dailyDefinition.discountAmount,
            claimedToday: claimedTodayCount > 0,
            expiresAt: end.toISOString(),
          }
        : null,
      vouchers: rows.map((row) => {
        const status: UserVoucherStatus = row.usedAt
          ? 'USED'
          : row.expiresAt.getTime() <= now.getTime()
            ? 'EXPIRED'
            : 'AVAILABLE';
        return {
          id: row.id,
          code: row.voucher.code,
          title: row.voucher.title,
          description: row.voucher.description,
          scope: row.voucher.scope,
          discountAmount: row.voucher.discountAmount,
          claimedAt: row.claimedAt.toISOString(),
          expiresAt: row.expiresAt.toISOString(),
          usedAt: row.usedAt ? row.usedAt.toISOString() : null,
          status,
        };
      }),
    };
  }

  async claimDaily(userId: string): Promise<VouchersResponse> {
    const definition = await this.prisma.voucherDefinition.findFirst({
      where: { isDaily: true, isActive: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!definition) {
      throw new NotFoundException('Kupon harian sedang tidak tersedia');
    }

    const now = new Date();
    const { start, end } = jakartaDayBounds(now);
    const existing = await this.prisma.userVoucher.count({
      where: {
        userId,
        voucherId: definition.id,
        claimedAt: { gte: start, lte: end },
      },
    });
    if (existing > 0) {
      throw new ConflictException('Kupon gratis ongkir hari ini sudah diklaim. Coba lagi besok.');
    }

    await this.prisma.userVoucher.create({
      data: { userId, voucherId: definition.id, expiresAt: end },
    });
    return this.getMine(userId);
  }

  async redeem(userId: string, rawCode: string): Promise<VouchersResponse> {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      throw new BadRequestException('Kode voucher wajib diisi');
    }
    const definition = await this.prisma.voucherDefinition.findFirst({
      where: { code, isActive: true },
    });
    if (!definition) {
      throw new NotFoundException('Kode voucher tidak ditemukan atau tidak aktif');
    }
    if (definition.isDaily) {
      throw new BadRequestException('Kupon harian diklaim lewat tombol klaim harian');
    }

    const existing = await this.prisma.userVoucher.count({
      where: { userId, voucherId: definition.id },
    });
    if (existing > 0) {
      throw new ConflictException('Kode voucher sudah pernah ditukar');
    }

    const expiresAt = new Date(Date.now() + definition.validDays * 24 * 60 * 60 * 1000);
    await this.prisma.userVoucher.create({
      data: { userId, voucherId: definition.id, expiresAt },
    });
    return this.getMine(userId);
  }
}
