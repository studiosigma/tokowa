"use client";

import { use } from 'react';
import { ShoppingBag, ShoppingCart, ClipboardCheck, MessageSquare, ChevronRight, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function HowToOrderPage({ params }: { params: Promise<{ store_slug: string }> }) {
  const { store_slug } = use(params);

  const steps = [
    {
      title: "Pilih Produk Favorit",
      description: "Telusuri katalog produk kami dan klik tombol tambah (+) pada produk yang ingin Anda beli.",
      icon: <ShoppingBag className="w-6 h-6 text-primary-500" />,
    },
    {
      title: "Cek Keranjang Belanja",
      description: "Buka keranjang belanja di pojok kanan bawah atau melalui menu navigasi untuk meninjau pesanan Anda.",
      icon: <ShoppingCart className="w-6 h-6 text-primary-500" />,
    },
    {
      title: "Isi Data Pengiriman",
      description: "Klik checkout dan isi formulir data pengiriman dengan lengkap untuk memudahkan kurir kami.",
      icon: <ClipboardCheck className="w-6 h-6 text-primary-500" />,
    },
    {
      title: "Konfirmasi via WhatsApp",
      description: "Anda akan diarahkan ke WhatsApp untuk mengirimkan rincian pesanan secara otomatis kepada admin kami.",
      icon: <MessageSquare className="w-6 h-6 text-primary-500" />,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link 
        href={`/${store_slug}`} 
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary-600 transition-colors mb-8 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Kembali ke Toko
      </Link>

      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight mb-4">
          Cara <span className="text-primary-600">Berbelanja</span>
        </h1>
        <p className="text-lg text-gray-500 font-medium max-w-2xl mx-auto">
          Nikmati kemudahan berbelanja di toko kami dengan sistem checkout WhatsApp yang praktis dan cepat.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {steps.map((step, index) => (
          <div 
            key={index} 
            className="relative bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <span className="text-8xl font-black">{index + 1}</span>
            </div>
            
            <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mb-6 ring-4 ring-white shadow-sm">
              {step.icon}
            </div>
            
            <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                {index + 1}
              </span>
              {step.title}
            </h3>
            <p className="text-gray-500 font-medium leading-relaxed">
              {step.description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-16 bg-gray-900 rounded-[2.5rem] p-8 md:p-12 text-center text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary-500/20 via-transparent to-transparent opacity-50"></div>
        
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-extrabold mb-6">Siap untuk memulai pesanan pertama Anda?</h2>
          <Link 
            href={`/${store_slug}`}
            className="inline-flex items-center gap-2 px-10 py-4 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-2xl shadow-xl hover:shadow-primary-500/40 transition-all transform hover:-translate-y-1 active:scale-95"
          >
            Mulai Belanja Sekarang <ChevronRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
