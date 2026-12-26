"use client";

import { use } from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function DisclaimerPage({ params }: { params: Promise<{ store_slug: string }> }) {
  const { store_slug } = use(params);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link 
        href={`/${store_slug}`} 
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary-600 transition-colors mb-8 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Kembali ke Toko
      </Link>

      <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mb-8">
          <AlertTriangle className="w-8 h-8 text-amber-500" />
        </div>
        
        <h1 className="text-3xl font-extrabold text-gray-900 mb-6">Disclaimer & Kebijakan</h1>
        
        <div className="prose prose-slate prose-lg max-w-none text-gray-600 font-medium leading-relaxed space-y-6">
          <p>
            Selamat datang di layanan kami. Dengan menggunakan layanan ini, Anda menyetujui syarat dan ketentuan berikut:
          </p>
          
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">1. Produk & Akurasi Data</h2>
            <p>
              Kami berusaha sebaik mungkin untuk memberikan informasi produk yang akurat. Namun, kami tidak bertanggung jawab atas ketidakakuratan gambar, deskripsi, atau harga yang mungkin terjadi karena kesalahan teknis.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">2. Transaksi WhatsApp</h2>
            <p>
              Transaksi dilakukan secara langsung antara Anda dan penjual melalui platform WhatsApp. Kami hanya menyediakan media katalog dan format pesanan. Segala sengketa pembayaran atau pengiriman harus diselesaikan langsung dengan pihak toko.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">3. Batasan Tanggung Jawab</h2>
            <p>
              Kami tidak bertanggung jawab atas kerugian materiil maupun immateriil yang timbul akibat penyalahgunaan platform ini oleh pihak manapun.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
