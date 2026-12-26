"use client";

import Link from 'next/link';
import { ArrowRight, ShoppingCart, Store, CheckCircle2, TrendingUp, Component, Download } from 'lucide-react';

export default function LandingPage() {
   return (
      <div className="min-h-screen bg-slate-50 font-sans selection:bg-primary-200">

         {/* Navbar Minimal */}
         <nav className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md z-50 border-b border-gray-100">
            <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm">
                     <img src="/icons/icon-192.png" alt="TokoWA Logo" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-xl font-extrabold text-gray-900 tracking-tight">TokoWA</span>
               </div>

               <Link href="/login" className="px-5 sm:px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-full text-xs sm:text-sm shadow-md transition transform hover:scale-105 active:scale-95">
                  Masuk Merchant
               </Link>
            </div>
         </nav>

         {/* Hero Section */}
         <section className="pt-28 sm:pt-40 pb-16 sm:pb-20 px-5 sm:px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-100 text-green-700 font-bold text-xs sm:text-sm mb-6 sm:mb-8 border border-green-200">
               <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
               Release Versi 2.0: Optimasi Super Cepat (SSR)
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-gray-900 tracking-tighter mb-6 sm:mb-8 leading-tight">
               Checkout ke WhatsApp,{' '}
               <br className="hidden md:block" />
               <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-green-400">Tanpa Potongan Komisi.</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-500 mb-10 max-w-2xl font-medium leading-relaxed">
               Jualan Laris, Tapi Keuntungan Dipotong Habis? Capek!<br />

               Jadikan Bisnis Anda mandiri dengan ekosistem e-commerce instan. Cukup 30 detik untuk mulai jualan tanpa biaya platform yang mencekik.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
               <Link href="/login" className="flex items-center justify-center gap-2 px-8 py-4 bg-primary-600 text-white rounded-2xl font-bold text-lg hover:bg-primary-700 transition shadow-xl hover:shadow-2xl">
                  Buat Toko Gratis <ArrowRight className="w-5 h-5" />
               </Link>
            </div>

            {/* Hero Image Showcase (Desktop & Mobile) */}
            <div className="mt-20 w-full max-w-6xl mx-auto px-4 relative group">
               <div className="relative rounded-3xl overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] bg-white border border-gray-100">
                  <div className="aspect-[16/10] sm:aspect-video relative">
                     {/* Main Desktop Dashboard Preview */}
                     <img
                        src="/assets/showcase/dashboard.png"
                        alt="TokoWA Dashboard Management"
                        className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100 transition-opacity duration-700"
                     />
                     <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent"></div>

                     {/* Floating Mobile Screens for depth and context */}
                     <div className="absolute -bottom-10 -right-10 w-[280px] hidden lg:block transform rotate-[-6deg] group-hover:rotate-0 transition-all duration-700 hover:z-20">
                        <div className="bg-white p-2 rounded-[2.5rem] shadow-2xl border-4 border-gray-900 overflow-hidden aspect-[9/19.5]">
                           <img src="/assets/showcase/home.jpg" alt="Storefront Mobile" className="w-full h-full object-cover object-top rounded-[2rem]" />
                        </div>
                     </div>

                     <div className="absolute bottom-10 left-10 w-[240px] hidden xl:block transform rotate-[6deg] group-hover:rotate-0 transition-all duration-700 hover:z-20">
                        <div className="bg-white p-2 rounded-[2.5rem] shadow-2xl border-4 border-gray-900 overflow-hidden aspect-[9/19.5]">
                           <img src="/assets/showcase/cart.jpg" alt="Checkout Mobile" className="w-full h-full object-cover object-top rounded-[2rem]" />
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </section>

         {/* Feature Highlight: Ease of Use */}
         <section className="py-24 bg-slate-50 overflow-hidden">
            <div className="max-w-7xl mx-auto px-6">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                  <div>
                     <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tighter mb-8 leading-tight">
                        Kelola Produk Secepat <br /> <span className="text-primary-600">Mengetik Pesan.</span>
                     </h2>
                     <p className="text-lg text-gray-500 mb-8 font-medium leading-relaxed">
                        Interface yang kami desain khusus untuk kecepatan. Tambah produk, kelola stok, hingga kustomisasi kategori dilakukan dengan navigasi yang sangat intuitif.
                     </p>
                     <ul className="space-y-4 mb-10">
                        <li className="flex items-center gap-3 text-gray-700 font-bold">
                           <CheckCircle2 className="w-6 h-6 text-emerald-500" /> Manajemen Produk Terpusat
                        </li>
                        <li className="flex items-center gap-3 text-gray-700 font-bold">
                           <CheckCircle2 className="w-6 h-6 text-emerald-500" /> Dashboard Responsif (HP & Desktop)
                        </li>
                        <li className="flex items-center gap-3 text-gray-700 font-bold">
                           <CheckCircle2 className="w-6 h-6 text-emerald-500" /> Preview Toko Langsung Dari Admin
                        </li>
                     </ul>
                     <Link href="/login" className="inline-flex items-center gap-2 px-8 py-4 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition">
                        Coba Dashboard Sekarang
                     </Link>
                  </div>
                  <div className="relative">
                     <div className="bg-white p-4 rounded-3xl shadow-2xl border border-gray-100 relative z-10 overflow-hidden group">
                        <img src="/assets/showcase/dashboard.png" alt="Dashboard Preview" className="w-full rounded-2xl group-hover:scale-105 transition-transform duration-1000" />
                     </div>
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-primary-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -z-0"></div>

                     {/* Floating Mobile Version of Sidebar */}
                     <div className="absolute -left-12 -bottom-12 w-48 hidden md:block z-20">
                        <div className="bg-white p-2 rounded-[2rem] shadow-2xl border-4 border-gray-900 overflow-hidden aspect-[9/19.5]">
                           <img src="/assets/showcase/sidebar.jpg" alt="Sidebar Mobile" className="w-full h-full object-cover rounded-[1.5rem]" />
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </section>

         {/* Features Grid */}
         <section className="bg-white py-24 border-y border-gray-100">
            <div className="max-w-7xl mx-auto px-6">
               <h2 className="text-3xl font-extrabold text-center mb-16 tracking-tight">Kelebihan Bertransaksi via TokoWA</h2>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100">
                     <div className="w-14 h-14 bg-primary-100 text-primary-600 rounded-2xl flex items-center justify-center mb-6">
                        <ShoppingCart className="w-7 h-7" />
                     </div>
                     <h3 className="text-xl font-bold mb-3 text-gray-900">Keranjang Belanja Pintar</h3>
                     <p className="text-gray-500 font-medium">Pembeli bebas menambahkan barang dan memodifikasi jumlah layaknya di Shopee/Tokopedia.</p>
                  </div>

                  <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100">
                     <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                        <Download className="w-7 h-7" />
                     </div>
                     <h3 className="text-xl font-bold mb-3 text-gray-900">Impor Produk Massal</h3>
                     <p className="text-gray-500 font-medium">Cukup unggah file .xlsx dari Marketplace lama Anda, sistem kami akan menyusun etalase dalam hitungan detik.</p>
                  </div>

                  <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100">
                     <div className="w-14 h-14 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center mb-6">
                        <TrendingUp className="w-7 h-7" />
                     </div>
                     <h3 className="text-xl font-bold mb-3 text-gray-900">Bebas Potongan Komisi</h3>
                     <p className="text-gray-500 font-medium">Uang hasil penjualan mendarat seutuhnya ke Anda karena proses deal terjadi murni di personal WhatsApp.</p>
                  </div>
               </div>
            </div>
         </section>

         {/* Final Call to Action */}
         <section className="py-24 max-w-5xl mx-auto px-6 text-center">
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">Tinggalkan Cara Lama, <br className="hidden md:block" /> <span className="text-primary-600">Mulai Gratis Selamanya.</span></h2>
            <p className="text-lg text-gray-500 mb-10 max-w-2xl mx-auto font-medium">Bukan sekadar website, tapi mitra pertumbuhan bisnis UMKM Anda di era digital.</p>
            <Link href="/login" className="inline-flex items-center justify-center gap-2 px-10 py-5 bg-primary-600 text-white rounded-2xl font-bold text-xl hover:bg-primary-700 transition shadow-xl hover:shadow-primary-600/40 transform hover:-translate-y-1">
               Daftar Sekarang Tanpa Biaya <ArrowRight className="w-6 h-6" />
            </Link>
            <div className="mt-8 flex items-center justify-center gap-6 text-sm text-gray-400 font-bold">
               <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Tanpa Kartu Kredit</span>
               <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Setup 30 Detik</span>
               <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Support via WhatsApp</span>
            </div>
         </section>

         {/* Footer */}
         <footer className="bg-white border-t border-gray-100 py-12">
            <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-gray-400 text-sm font-medium">
               <div className="flex items-center gap-2 mb-4 md:mb-0">
                  <Store className="w-5 h-5" /> TokoWA Software. Hak Cipta Dilindungi 2026.
               </div>
               <div className="flex gap-6">
                  <Link href="/terms" className="hover:text-primary-600">Ketentuan Layanan</Link>
                  <Link href="/privacy" className="hover:text-primary-600">Kebijakan Privasi</Link>
                  <Link href="/delete-account" className="hover:text-primary-600">Hapus Akun</Link>
               </div>
            </div>
         </footer>
      </div>
   );
}
