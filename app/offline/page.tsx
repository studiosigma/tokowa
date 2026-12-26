"use client";

import { WifiOff, RefreshCw } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-white rounded-3xl p-8 shadow-xl border border-gray-100 text-center space-y-5">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <WifiOff className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-gray-900">Koneksi Terputus</h1>
        <p className="text-sm text-gray-500 font-medium leading-relaxed">
          Anda sedang offline. Periksa koneksi internet HP Anda lalu muat ulang untuk membuka dashboard atau etalase toko.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
