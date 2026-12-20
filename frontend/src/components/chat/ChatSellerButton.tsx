import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useStartConversation } from '@/features/chat/queries';
import { useAuth } from '@/lib/auth';

interface ChatSellerButtonProps {
  sellerId: string;
  productId?: string;
}

export function ChatSellerButton({ sellerId, productId }: ChatSellerButtonProps) {
  const router = useRouter();
  const { status, user } = useAuth();
  const start = useStartConversation();

  if (status !== 'authenticated' || user?.role !== 'CUSTOMER') return null;

  async function handleStart() {
    try {
      const conversation = await start.mutateAsync({ sellerId, productId });
      await router.push(`/chat/${conversation.id}`);
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : 'Percakapan gagal dimulai.';
      toast.error(message);
    }
  }

  return (
    <Button variant="secondary" loading={start.isPending} onClick={() => void handleStart()}>
      Chat Penjual
    </Button>
  );
}
