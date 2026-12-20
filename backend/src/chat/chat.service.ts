import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateConversationDto, SendMessageDto } from './dto/chat.dto.js';

export interface ChatParty {
  id: string;
  name: string;
  role: 'CUSTOMER' | 'SELLER';
  avatar: string | null;
}

export interface ChatProductContext {
  id: string;
  name: string;
  slug: string;
}

export interface ChatMessageView {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  isMine: boolean;
}

export interface ConversationSummary {
  id: string;
  otherParty: ChatParty;
  product: ChatProductContext | null;
  lastMessage: ChatMessageView | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail {
  id: string;
  otherParty: ChatParty;
  product: ChatProductContext | null;
  messages: ChatMessageView[];
}

const PARTY_SELECT = { id: true, name: true, role: true, avatar: true } as const;
const PRODUCT_SELECT = { id: true, name: true, slug: true } as const;

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async listConversations(userId: string): Promise<ConversationSummary[]> {
    const conversations = await this.prisma.conversation.findMany({
      where: { OR: [{ customerId: userId }, { sellerId: userId }] },
      include: {
        customer: { select: PARTY_SELECT },
        seller: { select: PARTY_SELECT },
        product: { select: PRODUCT_SELECT },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return Promise.all(
      conversations.map(async (conversation) => {
        const otherParty = conversation.customerId === userId ? conversation.seller : conversation.customer;
        const last = conversation.messages[0];
        const unreadCount = await this.prisma.message.count({
          where: { conversationId: conversation.id, senderId: { not: userId }, readAt: null },
        });
        return {
          id: conversation.id,
          otherParty,
          product: conversation.product,
          lastMessage: last ? this.toMessageView(last, userId) : null,
          unreadCount,
          createdAt: conversation.createdAt.toISOString(),
          updatedAt: conversation.updatedAt.toISOString(),
        };
      }),
    );
  }

  async startConversation(customerId: string, dto: CreateConversationDto): Promise<ConversationSummary> {
    if (customerId === dto.sellerId) {
      throw new BadRequestException('Tidak dapat memulai percakapan dengan diri sendiri');
    }
    const seller = await this.prisma.user.findFirst({
      where: { id: dto.sellerId, role: 'SELLER' },
      select: PARTY_SELECT,
    });
    if (!seller) {
      throw new NotFoundException('Penjual tidak ditemukan');
    }

    let product: ChatProductContext | null = null;
    if (dto.productId) {
      const found = await this.prisma.product.findUnique({
        where: { id: dto.productId },
        select: { id: true, name: true, slug: true, sellerId: true },
      });
      if (!found) {
        throw new NotFoundException('Produk tidak ditemukan');
      }
      if (found.sellerId !== dto.sellerId) {
        throw new BadRequestException('Produk bukan milik penjual tersebut');
      }
      product = { id: found.id, name: found.name, slug: found.slug };
    }

    const existing = await this.prisma.conversation.findUnique({
      where: { customerId_sellerId: { customerId, sellerId: dto.sellerId } },
      include: {
        customer: { select: PARTY_SELECT },
        seller: { select: PARTY_SELECT },
        product: { select: PRODUCT_SELECT },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    if (existing) {
      if (dto.productId && !existing.productId) {
        const updated = await this.prisma.conversation.update({
          where: { id: existing.id },
          data: { productId: dto.productId },
          include: {
            customer: { select: PARTY_SELECT },
            seller: { select: PARTY_SELECT },
            product: { select: PRODUCT_SELECT },
            messages: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        });
        return this.toSummary(updated, customerId);
      }
      return this.toSummary(existing, customerId);
    }

    const created = await this.prisma.conversation.create({
      data: { customerId, sellerId: dto.sellerId, productId: dto.productId ?? null },
      include: {
        customer: { select: PARTY_SELECT },
        seller: { select: PARTY_SELECT },
        product: { select: PRODUCT_SELECT },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    return {
      id: created.id,
      otherParty: created.seller,
      product: product ?? created.product,
      lastMessage: null,
      unreadCount: 0,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  async getMessages(userId: string, conversationId: string): Promise<ConversationDetail> {
    const conversation = await this.findParticipantConversation(userId, conversationId);
    await this.prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });
    const messages = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
    return {
      id: conversation.id,
      otherParty: conversation.customerId === userId ? conversation.seller : conversation.customer,
      product: conversation.product,
      messages: messages.map((message) => this.toMessageView(message, userId)),
    };
  }

  async sendMessage(userId: string, conversationId: string, dto: SendMessageDto): Promise<ChatMessageView> {
    await this.findParticipantConversation(userId, conversationId);
    const now = new Date();
    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: { conversationId, senderId: userId, body: dto.body },
      }),
      this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: now },
      }),
    ]);
    return this.toMessageView(message, userId);
  }

  private async findParticipantConversation(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        customer: { select: PARTY_SELECT },
        seller: { select: PARTY_SELECT },
        product: { select: PRODUCT_SELECT },
      },
    });
    if (!conversation) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }
    if (conversation.customerId !== userId && conversation.sellerId !== userId) {
      throw new ForbiddenException('Anda bukan peserta percakapan ini');
    }
    return conversation;
  }

  private toSummary(
    conversation: {
      id: string;
      customerId: string;
      sellerId: string;
      customer: ChatParty;
      seller: ChatParty;
      product: ChatProductContext | null;
      messages: Array<{
        id: string;
        conversationId: string;
        senderId: string;
        body: string;
        readAt: Date | null;
        createdAt: Date;
      }>;
      createdAt: Date;
      updatedAt: Date;
    },
    userId: string,
  ): ConversationSummary {
    const otherParty = conversation.customerId === userId ? conversation.seller : conversation.customer;
    const last = conversation.messages[0];
    return {
      id: conversation.id,
      otherParty,
      product: conversation.product,
      lastMessage: last ? this.toMessageView(last, userId) : null,
      unreadCount: 0,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    };
  }

  private toMessageView(
    message: {
      id: string;
      conversationId: string;
      senderId: string;
      body: string;
      readAt: Date | null;
      createdAt: Date;
    },
    userId: string,
  ): ChatMessageView {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
      readAt: message.readAt ? message.readAt.toISOString() : null,
      isMine: message.senderId === userId,
    };
  }
}
