"use client";

import { useState, useEffect } from 'react';
import { Share, PlusSquare, MoreVertical, X, Download, Smartphone, ChevronUp } from 'lucide-react';

export default function PWAInstallGuide() {
  const [show, setShow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'desktop'>('desktop');

  useEffect(() => {
    try {
      if (localStorage.getItem('tokowa-pwa-dismissed') === '1') return;
    } catch {
      // Ignore storage access errors in restricted webviews
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isAndroid = /android/.test(ua);

    if (isIOS) setPlatform('ios');
    else if (isAndroid) setPlatform('android');
    else setPlatform('desktop');

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as any).standalone
      || document.referrer.includes('android-app://');

    if (!isStandalone) {
      const timer = setTimeout(() => setShow(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setExpanded(false);
    setShow(false);
    try {
      localStorage.setItem('tokowa-pwa-dismissed', '1');
    } catch {
      // Ignore storage errors
    }
  };

  if (!show) return null;

  if (!expanded) {
    return (
      <div className="fixed bottom-4 right-4 z-40 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="inline-flex items-center gap-1.5 bg-white border border-primary-200 rounded-full shadow-lg p-1.5 pl-2.5">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-2 text-xs font-extrabold text-gray-800 hover:text-primary-600 transition-colors pr-1"
          >
            <span className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center shrink-0">
              <Smartphone size={13} />
            </span>
            <span>Pasang Aplikasi</span>
            <ChevronUp size={14} className="text-primary-600" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup panduan pasang aplikasi"
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50 animate-in fade-in slide-in-from-bottom-6 duration-300">
      <div className="bg-white rounded-2xl shadow-2xl border border-primary-100 p-5 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary-50 rounded-full opacity-50 pointer-events-none" />

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup panduan pasang aplikasi"
          className="absolute top-3 right-3 p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-3.5">
          <div className="bg-primary-600 p-2.5 rounded-xl text-white shadow-lg shrink-0">
            <Smartphone size={20} />
          </div>

          <div className="flex-1 pr-5">
            <h3 className="font-bold text-gray-900 text-sm">Pasang Aplikasi TokoWA</h3>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed">
              Akses toko lebih cepat &amp; hemat kuota langsung dari layar utama HP.
            </p>

            <div className="mt-3 pt-3 border-t border-gray-100">
              {platform === 'ios' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-primary-700 uppercase tracking-wider">Cara Pasang (iPhone/iPad):</p>
                  <div className="flex items-center gap-2.5 text-xs text-gray-700 bg-gray-50 p-2 rounded-lg">
                    <div className="bg-white p-1 rounded shadow-sm"><Share size={14} className="text-blue-500" /></div>
                    <span>Klik tombol <b>&lsquo;Share&rsquo;</b> di bawah</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-gray-700 bg-gray-50 p-2 rounded-lg">
                    <div className="bg-white p-1 rounded shadow-sm"><PlusSquare size={14} /></div>
                    <span>Pilih <b>&lsquo;Add to Home Screen&rsquo;</b></span>
                  </div>
                </div>
              )}

              {platform === 'android' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-primary-700 uppercase tracking-wider">Cara Pasang (Android):</p>
                  <div className="flex items-center gap-2.5 text-xs text-gray-700 bg-gray-50 p-2 rounded-lg">
                    <div className="bg-white p-1 rounded shadow-sm"><MoreVertical size={14} /></div>
                    <span>Klik <b>titik tiga</b> di pojok kanan atas</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-gray-700 bg-gray-50 p-2 rounded-lg">
                    <div className="bg-white p-1 rounded shadow-sm"><Download size={14} /></div>
                    <span>Pilih <b>&lsquo;Install App&rsquo;</b> / <b>&lsquo;Tambahkan ke Utama&rsquo;</b></span>
                  </div>
                </div>
              )}

              {platform === 'desktop' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-primary-700 uppercase tracking-wider">Cara Pasang (Laptop/PC):</p>
                  <div className="flex items-center gap-2.5 text-xs text-gray-700 bg-gray-50 p-2 rounded-lg">
                    <div className="bg-white p-1 rounded shadow-sm"><Download size={14} /></div>
                    <span>Klik ikon <b>&lsquo;Install&rsquo;</b> di address bar atas</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="flex-1 bg-gray-100 text-gray-700 text-xs font-bold py-2 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Perkecil
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="flex-1 bg-primary-50 text-primary-700 text-xs font-bold py-2 rounded-lg hover:bg-primary-100 transition-colors"
              >
                Nanti Saja
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
