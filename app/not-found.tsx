import Link from 'next/link';
import { Store } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-gray-100 text-center space-y-5">
        <div className="w-16 h-16 bg-primary-50 text-primary-600 rounded-2xl flex items-center justify-center mx-auto">
          <Store className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-black text-gray-900">404</h1>
        <h2 className="text-xl font-extrabold text-gray-900">Halaman Tidak Ditemukan</h2>
        <p className="text-sm text-gray-500 font-medium">
          Tautan yang Anda buka tidak tersedia atau toko telah dinonaktifkan.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center w-full py-3.5 px-6 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors"
        >
          Kembali ke Beranda TokoWA
        </Link>
      </div>
    </div>
  );
}
