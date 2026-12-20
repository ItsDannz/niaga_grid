import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { estimateShippingDays, ShippingEstimate } from '../orders/shipping-estimate.js';

export interface ShippingSellerInput {
  sellerId: string;
  sellerName: string;
  storeCity: string | null;
  storeProvince: string | null;
  itemCount: number;
  subtotal: number;
}

export interface ShippingGroup extends ShippingSellerInput {
  shippingCost: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
}

export interface ShippingQuote {
  subtotal: number;
  shippingCost: number;
  total: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  groups: ShippingGroup[];
}

export const SHIPPING_RATES = {
  sameCity: 10_000,
  sameProvince: 18_000,
  otherProvince: 30_000,
} as const;

function costForEstimate(estimate: ShippingEstimate): number {
  if (estimate.maxDays <= 2) return SHIPPING_RATES.sameCity;
  if (estimate.maxDays <= 4) return SHIPPING_RATES.sameProvince;
  return SHIPPING_RATES.otherProvince;
}

@Injectable()
export class ShippingService {
  constructor(private readonly prisma: PrismaService) {}

  quoteGroups(sellers: ShippingSellerInput[], destinationCity: string): ShippingQuote {
    const groups: ShippingGroup[] = sellers.map((seller) => {
      const estimate = estimateShippingDays({
        sellerCity: seller.storeCity,
        sellerProvince: seller.storeProvince,
        destinationCity,
      });
      return {
        ...seller,
        shippingCost: costForEstimate(estimate),
        estimatedDaysMin: estimate.minDays,
        estimatedDaysMax: estimate.maxDays,
      };
    });
    const subtotal = groups.reduce((sum, group) => sum + group.subtotal, 0);
    const shippingCost = groups.reduce((sum, group) => sum + group.shippingCost, 0);
    return {
      subtotal,
      shippingCost,
      total: subtotal + shippingCost,
      estimatedDaysMin: groups.length ? Math.max(...groups.map((group) => group.estimatedDaysMin)) : 4,
      estimatedDaysMax: groups.length ? Math.max(...groups.map((group) => group.estimatedDaysMax)) : 7,
      groups,
    };
  }

  async estimateCart(customerId: string, destinationCity: string): Promise<ShippingQuote> {
    const cart = await this.prisma.cart.findUnique({
      where: { customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                price: true,
                sellerId: true,
                seller: { select: { name: true, storeCity: true, storeProvince: true } },
              },
            },
          },
        },
      },
    });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Keranjang kosong');
    }

    const bySeller = new Map<string, ShippingSellerInput>();
    for (const item of cart.items) {
      const existing = bySeller.get(item.product.sellerId) ?? {
        sellerId: item.product.sellerId,
        sellerName: item.product.seller.name,
        storeCity: item.product.seller.storeCity,
        storeProvince: item.product.seller.storeProvince,
        itemCount: 0,
        subtotal: 0,
      };
      existing.itemCount += item.qty;
      existing.subtotal += item.product.price * item.qty;
      bySeller.set(item.product.sellerId, existing);
    }

    return this.quoteGroups([...bySeller.values()], destinationCity);
  }
}
