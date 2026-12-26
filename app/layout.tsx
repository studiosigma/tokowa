import './globals.css';
import { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import FeedbackProvider from '../components/FeedbackProvider';

export const metadata: Metadata = {
  title: 'TokoWA — Toko Online WhatsApp Tanpa Komisi',
  description: 'Buat toko online gratis dan checkout langsung ke WhatsApp. Tanpa potongan komisi. Platform SaaS untuk UMKM Indonesia.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TokoWA',
    startupImage: [],
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/icon-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#22c55e',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};


export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&family=Montserrat:wght@400;500;700;800&family=Outfit:wght@400;500;700;800&family=Poppins:wght@400;500;700;800&family=Roboto:wght@400;500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <FeedbackProvider />
        <Script
          id="register-sw"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js').then(reg => {
                    console.log('[TokoWA PWA] Service Worker Active:', reg.scope);
                  }).catch(err => {
                    console.log('[TokoWA PWA] SW Error:', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
