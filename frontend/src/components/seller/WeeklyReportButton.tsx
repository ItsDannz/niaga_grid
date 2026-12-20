import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

export function WeeklyReportButton() {
  const [sending, setSending] = useState(false);

  async function handleSend() {
    setSending(true);
    try {
      await apiFetch<{ message: string }>('/seller/reports/weekly-summary', { method: 'POST' });
      toast.success('Ringkasan penjualan mingguan dikirim ke email Anda.');
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : 'Ringkasan mingguan gagal dikirim.');
    } finally {
      setSending(false);
    }
  }

  return (
    <Button variant="secondary" loading={sending} onClick={() => void handleSend()}>
      Kirim Ringkasan Mingguan
    </Button>
  );
}
