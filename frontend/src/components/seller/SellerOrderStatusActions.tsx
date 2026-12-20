import { Button } from '@/components/ui/button';
import type { OrderStatus } from '@/features/orders/types';
import { confirmStatusMessage, statusActions } from '@/features/seller-orders/transitions';

interface SellerOrderStatusActionsProps {
  status: OrderStatus;
  pendingStatus?: OrderStatus;
  onSelect: (target: OrderStatus) => void;
}

export function SellerOrderStatusActions({ status, pendingStatus, onSelect }: SellerOrderStatusActionsProps) {
  const actions = statusActions(status);

  if (actions.length === 0) {
    return <p className="text-sm text-ink-soft">Tidak ada aksi status untuk pesanan ini.</p>;
  }

  function request(target: OrderStatus) {
    if (window.confirm(confirmStatusMessage(target))) onSelect(target);
  }

  return (
    <div role="group" aria-label="Aksi status pesanan" className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button
          key={action.target}
          variant={action.variant}
          loading={pendingStatus === action.target}
          disabled={pendingStatus !== undefined}
          onClick={() => request(action.target)}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}
