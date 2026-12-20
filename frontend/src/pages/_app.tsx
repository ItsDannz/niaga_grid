import 'leaflet/dist/leaflet.css';
import '@/styles/globals.css';
import { useState } from 'react';
import type { AppProps } from 'next/app';
import { Lexend, Outfit } from 'next/font/google';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/lib/auth';
import { createQueryClient } from '@/lib/query-client';

const lexend = Lexend({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-lexend',
  fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

const outfit = Outfit({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
  fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className={`${lexend.variable} ${outfit.variable} font-body min-h-screen bg-canvas text-ink-soft`}>
          <Component {...pageProps} />
          <Toaster richColors closeButton theme="light" />
        </div>
      </AuthProvider>
    </QueryClientProvider>
  );
}
