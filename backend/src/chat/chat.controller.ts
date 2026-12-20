import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import {
  ChatMessageView,
  ChatService,
  ConversationDetail,
  ConversationSummary,
} from './chat.service.js';
import { CreateConversationDto, SendMessageDto } from './dto/chat.dto.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  async list(@CurrentUser() user: JwtAuthPayload): Promise<ConversationSummary[]> {
    return this.chatService.listConversations(user.userId);
  }

  @Roles(Role.CUSTOMER)
  @Post('conversations')
  async start(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: CreateConversationDto,
  ): Promise<ConversationSummary> {
    return this.chatService.startConversation(user.userId, dto);
  }

  @Get('conversations/:id/messages')
  async messages(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<ConversationDetail> {
    return this.chatService.getMessages(user.userId, id);
  }

  @Post('conversations/:id/messages')
  async send(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
  ): Promise<ChatMessageView> {
    return this.chatService.sendMessage(user.userId, id, dto);
  }
}
