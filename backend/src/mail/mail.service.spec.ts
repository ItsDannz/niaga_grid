import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service.js';
import { MailOrder, orderCancellationTemplate, orderConfirmationTemplate } from './mail.templates.js';

const order: MailOrder = {
  orderNumber: 'ORD-20261209-ABC123',
  total: 15000,
  shippingName: 'Siti <Rahma>',
  items: [{ productName: 'Kopi & Teh', qty: 2, lineTotal: 15000 }],
};

function configStub(): ConfigService {
  const values: Record<string, string | number> = {
    MAIL_HOST: '127.0.0.1',
    MAIL_PORT: 1025,
    MAIL_FROM: 'no-reply@niagagrid.local',
    MAIL_FROM_NAME: 'NiagaGrid',
  };
  return { getOrThrow: (key: string) => values[key] } as unknown as ConfigService;
}

describe('MailService', () => {
  it('tidak membuat koneksi SMTP saat NODE_ENV=test dan tidak melempar', async () => {
    const service = new MailService(configStub());
    await expect(service.sendOrderConfirmation('customer@example.com', order)).resolves.toBeUndefined();
    await expect(service.sendOrderCancellation('customer@example.com', order)).resolves.toBeUndefined();
    await expect(service.onModuleDestroy()).resolves.toBeUndefined();
  });
});

describe('mail templates', () => {
  it('menampilkan nomor, total, dan item pada email konfirmasi', () => {
    const html = orderConfirmationTemplate(order);
    expect(html).toContain('ORD-20261209-ABC123');
    expect(html).toContain('Rp15.000');
    expect(html).toContain('Kopi &amp; Teh');
  });

  it('meng-escape nama pengirim dan menandai pembatalan', () => {
    const html = orderCancellationTemplate(order);
    expect(html).toContain('Siti &lt;Rahma&gt;');
    expect(html).toContain('dibatalkan');
  });
});
