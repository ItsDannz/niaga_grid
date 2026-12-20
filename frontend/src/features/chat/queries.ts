import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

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

export interface ChatMessage {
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
  lastMessage: ChatMessage | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail {
  id: string;
  otherParty: ChatParty;
  product: ChatProductContext | null;
  messages: ChatMessage[];
}

export const chatKeys = {
  all: ['chat'] as const,
  conversations: ['chat', 'conversations'] as const,
  messages: (id: string) => ['chat', 'messages', id] as const,
};

export function fetchConversations(): Promise<ConversationSummary[]> {
  return apiFetch<ConversationSummary[]>('/chat/conversations');
}

export function startConversation(input: { sellerId: string; productId?: string }): Promise<ConversationSummary> {
  return apiFetch<ConversationSummary>('/chat/conversations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchConversationMessages(id: string): Promise<ConversationDetail> {
  return apiFetch<ConversationDetail>(`/chat/conversations/${encodeURIComponent(id)}/messages`);
}

export function sendChatMessage({ conversationId, body }: { conversationId: string; body: string }): Promise<ChatMessage> {
  return apiFetch<ChatMessage>(`/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export function useConversations(enabled = true) {
  return useQuery({
    queryKey: chatKeys.conversations,
    queryFn: fetchConversations,
    enabled,
    refetchInterval: enabled ? 15000 : false,
  });
}

export function useConversationMessages(id: string | undefined) {
  return useQuery({
    queryKey: chatKeys.messages(id ?? ''),
    queryFn: () => fetchConversationMessages(id as string),
    enabled: Boolean(id),
    refetchInterval: 4000,
  });
}

export function useStartConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startConversation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations });
    },
  });
}

export function useSendMessage(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => sendChatMessage({ conversationId: conversationId ?? '', body }),
    onSuccess: () => {
      if (!conversationId) return;
      void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations });
    },
  });
}
