import Head from 'next/head';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { SellerAvatar } from '@/components/sellers/SellerAvatar';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useConversations } from '@/features/chat/queries';
import { cn } from '@/lib/cn';

function formatChatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat('id-ID', sameDay ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }).format(date);
}

function ChatInbox() {
  const conversations = useConversations();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-body text-sm font-medium text-ink-muted">Komunikasi</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Pesan</h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Percakapan Anda dengan penjual atau pembeli. Pesan baru diperbarui otomatis.
          </p>
        </div>
        <Link href="/catalog" className={buttonClasses('secondary')}>
          Jelajahi Katalog
        </Link>
      </div>

      {conversations.isPending ? (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Memuat percakapan...</span>
          <Skeleton className="h-24 w-full rounded-card" />
          <Skeleton className="h-24 w-full rounded-card" />
        </div>
      ) : null}

      {conversations.isError ? (
        <Alert
          title="Percakapan tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void conversations.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          Periksa koneksi internet Anda, lalu coba lagi.
        </Alert>
      ) : null}

      {conversations.data && conversations.data.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-subtle p-8 text-center">
          <p className="mx-auto max-w-md text-sm text-ink-soft">
            Belum ada percakapan. Buka halaman produk atau toko penjual lalu tekan tombol <strong>Chat Penjual</strong>{' '}
            untuk memulai percakapan.
          </p>
          <Link href="/catalog" className={buttonClasses('primary', 'mt-4')}>
            Buka Katalog
          </Link>
        </div>
      ) : null}

      {conversations.data && conversations.data.length > 0 ? (
        <ul role="list" className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {conversations.data.map((conversation) => (
            <li key={conversation.id}>
              <Link
                href={`/chat/${conversation.id}`}
                className="flex items-start gap-3 p-4 motion-safe:transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset sm:gap-4 sm:p-5"
              >
                <SellerAvatar
                  name={conversation.otherParty.name}
                  avatar={conversation.otherParty.avatar}
                  className="size-11 border border-line text-sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-display text-base font-medium tracking-tight text-ink">
                      {conversation.otherParty.name}
                    </p>
                    <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">
                      {formatChatTime(conversation.lastMessage?.createdAt ?? conversation.updatedAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {conversation.otherParty.role === 'SELLER' ? 'Penjual' : 'Pembeli'}
                    {conversation.product ? ` · ${conversation.product.name}` : ''}
                  </p>
                  <p
                    className={cn(
                      'mt-1.5 truncate text-sm',
                      conversation.unreadCount > 0 ? 'font-medium text-ink' : 'text-ink-soft',
                    )}
                  >
                    {conversation.lastMessage
                      ? `${conversation.lastMessage.isMine ? 'Anda: ' : ''}${conversation.lastMessage.body}`
                      : 'Belum ada pesan.'}
                  </p>
                </div>
                {conversation.unreadCount > 0 ? (
                  <span className="mt-1 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 font-body text-[11px] font-semibold tabular-nums text-espresso-ink">
                    {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default function ChatInboxPage() {
  return (
    <AppLayout variant="workspace" width="form">
      <Head>
        <title>Pesan | NiagaGrid</title>
      </Head>
      <ProtectedRoute>
        <ChatInbox />
      </ProtectedRoute>
    </AppLayout>
  );
}
