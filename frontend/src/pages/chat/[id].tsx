import { useEffect, useRef, useState, type FormEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { SellerAvatar } from '@/components/sellers/SellerAvatar';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LoadingPanel } from '@/components/ui/skeleton';
import { useConversationMessages, useSendMessage } from '@/features/chat/queries';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';

function formatBubbleTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function ConversationView({ id }: { id: string | undefined }) {
  const conversation = useConversationMessages(id);
  const sendMessage = useSendMessage(id);
  const [body, setBody] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const messageCount = conversation.data?.messages.length ?? 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messageCount]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    try {
      await sendMessage.mutateAsync(trimmed);
      setBody('');
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : 'Pesan gagal dikirim.');
    }
  }

  if (!id || conversation.isPending) return <LoadingPanel label="Memuat percakapan..." />;

  if (conversation.isError) {
    const statusCode = conversation.error instanceof ApiError ? conversation.error.statusCode : 0;
    return (
      <Alert
        title={
          statusCode === 403
            ? 'Akses ditolak.'
            : statusCode === 404
              ? 'Percakapan tidak ditemukan.'
              : 'Percakapan tidak dapat dimuat'
        }
        action={
          <div className="flex flex-wrap gap-2">
            {statusCode !== 403 && statusCode !== 404 ? (
              <Button variant="secondary" onClick={() => void conversation.refetch()}>
                Coba Lagi
              </Button>
            ) : null}
            <Link
              href="/chat"
              className="inline-flex min-h-10 items-center rounded-control border border-line bg-canvas px-4 text-sm font-medium text-ink hover:bg-subtle"
            >
              Kembali ke Pesan
            </Link>
          </div>
        }
      >
        {statusCode === 403
          ? 'Anda tidak memiliki akses ke percakapan ini.'
          : statusCode === 404
            ? 'Percakapan yang Anda cari tidak tersedia.'
            : 'Periksa koneksi internet Anda, lalu coba lagi.'}
      </Alert>
    );
  }

  const data = conversation.data;
  if (!data) return null;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Link
          href="/chat"
          className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink"
        >
          ← Semua Pesan
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <SellerAvatar name={data.otherParty.name} avatar={data.otherParty.avatar} className="size-11 border border-line text-sm" />
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {data.otherParty.role === 'SELLER' ? (
                <Link href={`/sellers/${encodeURIComponent(data.otherParty.id)}`} className="hover:underline">
                  {data.otherParty.name}
                </Link>
              ) : (
                data.otherParty.name
              )}
            </h1>
            <p className="text-xs text-ink-muted">
              {data.otherParty.role === 'SELLER' ? 'Penjual' : 'Pembeli'}
              {data.product ? (
                <>
                  {' · '}
                  <Link
                    href={`/products/${encodeURIComponent(data.product.slug)}`}
                    className="font-medium text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink"
                  >
                    {data.product.name}
                  </Link>
                </>
              ) : null}
            </p>
          </div>
        </div>
      </div>

      <section
        aria-label="Riwayat pesan"
        className="flex h-[26rem] flex-col overflow-hidden rounded-card border border-line bg-surface sm:h-[30rem]"
      >
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {data.messages.length === 0 ? (
            <p className="mx-auto max-w-sm pt-10 text-center text-sm text-ink-soft">
              Belum ada pesan. Tulis pertanyaan Anda tentang produk atau pengiriman di bawah ini.
            </p>
          ) : null}
          {data.messages.map((message) => (
            <div key={message.id} className={cn('flex', message.isMine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[85%] rounded-card px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%]',
                  message.isMine ? 'bg-brand text-espresso-ink' : 'bg-subtle text-ink',
                )}
              >
                <p className="whitespace-pre-line break-words">{message.body}</p>
                <p
                  className={cn(
                    'mt-1 text-right text-[10px] tabular-nums',
                    message.isMine ? 'text-espresso-ink/65' : 'text-ink-muted',
                  )}
                >
                  {formatBubbleTime(message.createdAt)}
                </p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={(event) => void handleSend(event)} className="flex items-end gap-2 border-t border-line p-3 sm:p-4">
          <label htmlFor="chat-message" className="sr-only">
            Tulis pesan
          </label>
          <textarea
            id="chat-message"
            rows={1}
            maxLength={2000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Tulis pesan..."
            className="min-h-11 max-h-32 flex-1 resize-y rounded-input border border-field bg-canvas px-3.5 py-2.5 font-body text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          />
          <Button type="submit" loading={sendMessage.isPending} disabled={!body.trim()}>
            Kirim
          </Button>
        </form>
      </section>
    </div>
  );
}

export default function ChatConversationPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  return (
    <AppLayout variant="workspace" width="form">
      <Head>
        <title>Percakapan | NiagaGrid</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ProtectedRoute>
        <ConversationView id={router.isReady ? id : undefined} />
      </ProtectedRoute>
    </AppLayout>
  );
}
