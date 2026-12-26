"use client";

import { use } from 'react';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPage({ params }: { params: Promise<{ store_slug: string }> }) {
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
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-8">
          <ShieldCheck className="w-8 h-8 text-blue-600" />
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-6">Kebijakan Privasi</h1>

        <div className="space-y-6 text-gray-600 font-medium leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">1. Data Pengiriman Pembeli</h2>
            <p>
              Nama dan alamat pengiriman yang Anda isi di keranjang belanja disimpan secara lokal di perangkat Anda (localStorage) untuk mempermudah pengisian pesanan berikutnya dan hanya dikirimkan ke WhatsApp toko saat Anda menekan tombol checkout.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">2. Riwayat Checkout</h2>
            <p>
              Sistem mencatat ringkasan nilai transaksi dan daftar item yang dipilih guna keperluan analitik stok dan laporan penjualan pemilik toko.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2">3. Komunikasi Langsung</h2>
            <p>
              Percakapan lanjutan, konfirmasi pembayaran, dan pengiriman berlangsung langsung di aplikasi WhatsApp antara Anda dan admin toko.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
