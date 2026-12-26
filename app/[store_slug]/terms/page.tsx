"use client";

import { use } from 'react';
import { FileText, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TermsPage({ params }: { params: Promise<{ store_slug: string }> }) {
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
        <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mb-8">
          <FileText className="w-8 h-8 text-primary-600" />
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-6">Syarat &amp; Ketentuan</h1>

        <div className="space-y-6 text-gray-600 font-medium leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">1. Pemesanan &amp; Ketersediaan Stok</h2>
            <p>
              Harga dan ketersediaan produk dapat berubah sewaktu-waktu sesuai pembaruan dari penjual. Pastikan rincian pesanan sudah benar sebelum mengirim pesan ke WhatsApp admin toko.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">2. Pembayaran &amp; Pengiriman</h2>
            <p>
              Metode pembayaran, biaya pengiriman akhir, serta estimasi tiba dikonfirmasikan langsung oleh penjual melalui WhatsApp sebelum pesanan diproses.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">3. Penggunaan Layanan</h2>
            <p>
              Dengan berbelanja melalui etalase ini, Anda menyetujui untuk memberikan data pengiriman yang akurat guna kelancaran proses pengantaran barang.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
