import { Badge } from '@/components/ui/badge';
import type { Role } from '@/features/auth/types';

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  return (
    <Badge tone={role === 'SELLER' ? 'seller' : 'customer'} className={className}>
      {role}
    </Badge>
  );
}
