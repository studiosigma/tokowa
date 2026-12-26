"use client";

import { ReactNode } from 'react';
import { darkenHexColor, sanitizeFontFamily, sanitizeHexColor } from '../lib/theme';

export default function StoreThemeWrapper({
  themeColor,
  fontFamily,
  children,
}: {
  themeColor?: string | null;
  fontFamily?: string | null;
  children: ReactNode;
}) {
  const safeColor = sanitizeHexColor(themeColor, '#22c55e');
  const darkerColor = darkenHexColor(safeColor, 0.15);
  const safeFont = sanitizeFontFamily(fontFamily, 'Inter');

  return (
    <div
      className="storefront-theme flex flex-col min-h-screen"
      style={{
        fontFamily: `${safeFont}, sans-serif`,
        // @ts-ignore
        '--primary-500': safeColor,
        '--primary-600': darkerColor,
      }}
    >
      <style jsx global>{`
        .storefront-theme .bg-primary-500 { background-color: ${safeColor} !important; }
        .storefront-theme .bg-primary-600 { background-color: ${darkerColor} !important; }
        .storefront-theme .hover\\:bg-primary-600:hover { background-color: ${darkerColor} !important; }
        .storefront-theme .hover\\:bg-primary-700:hover { background-color: ${darkerColor} !important; }
        .storefront-theme .text-primary-500 { color: ${safeColor} !important; }
        .storefront-theme .text-primary-600 { color: ${safeColor} !important; }
        .storefront-theme .text-primary-700 { color: ${darkerColor} !important; }
        .storefront-theme .hover\\:text-primary-600:hover { color: ${safeColor} !important; }
        .storefront-theme .hover\\:text-primary-700:hover { color: ${darkerColor} !important; }
        .storefront-theme .bg-primary-50 { background-color: ${safeColor}14 !important; }
        .storefront-theme .bg-primary-100 { background-color: ${safeColor}24 !important; }
        .storefront-theme .border-primary-100 { border-color: ${safeColor}26 !important; }
        .storefront-theme .border-primary-200 { border-color: ${safeColor}40 !important; }
        .storefront-theme .border-primary-500 { border-color: ${safeColor} !important; }
        .storefront-theme .focus\\:border-primary-500:focus { border-color: ${safeColor} !important; }
        .storefront-theme .focus\\:ring-primary-500:focus { --tw-ring-color: ${safeColor} !important; }
      `}</style>
      {children}
    </div>
  );
}
