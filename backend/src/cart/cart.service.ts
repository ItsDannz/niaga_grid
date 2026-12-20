import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';
import { CartResponse, cartInclude, toCartResponse } from './mappers/cart.mapper.js';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(customerId: string): Promise<CartResponse> {
    await this.ensureCart(customerId);
    return this.loadCart(customerId);
  }

  async addItem(customerId: string, dto: AddCartItemDto): Promise<CartResponse> {
    const cart = await this.ensureCart(customerId);
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      select: { id: true, name: true, stock: true, isActive: true },
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    if (!product.isActive) {
      throw new BadRequestException('Produk tidak aktif');
    }

    const existing = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
      select: { qty: true },
    });
    const nextQty = (existing?.qty ?? 0) + dto.qty;
    if (nextQty > product.stock) {
      throw new BadRequestException(`Stok ${product.name} tidak cukup`);
    }

    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
      create: { cartId: cart.id, productId: product.id, qty: dto.qty },
      update: { qty: { increment: dto.qty } },
    });
    return this.loadCart(customerId);
  }

  async updateItem(
    customerId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponse> {
    const item = await this.findOwnedItem(customerId, itemId);
    if (dto.qty > item.product.stock) {
      throw new BadRequestException(`Stok ${item.product.name} tidak cukup`);
    }
    await this.prisma.cartItem.update({ where: { id: item.id }, data: { qty: dto.qty } });
    return this.loadCart(customerId);
  }

  async removeItem(customerId: string, itemId: string): Promise<CartResponse> {
    await this.findOwnedItem(customerId, itemId);
    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.loadCart(customerId);
  }

  private async ensureCart(customerId: string): Promise<{ id: string }> {
    return this.prisma.cart.upsert({
      where: { customerId },
      update: {},
      create: { customerId },
      select: { id: true },
    });
  }

  private async loadCart(customerId: string): Promise<CartResponse> {
    const cart = await this.prisma.cart.findUniqueOrThrow({
      where: { customerId },
      include: cartInclude,
    });
    return toCartResponse(cart);
  }

  private async findOwnedItem(customerId: string, itemId: string) {
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        cart: { select: { customerId: true } },
        product: { select: { name: true, stock: true } },
      },
    });
    if (!item) {
      throw new NotFoundException('Item keranjang tidak ditemukan');
    }
    if (item.cart.customerId !== customerId) {
      throw new ForbiddenException('Item keranjang bukan milik Anda');
    }
    return item;
  }
}
