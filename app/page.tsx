"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  ShoppingBag,
  Store,
  Download,
  QrCode,
  Truck,
  Zap,
  ChevronDown,
  Compass,
  LayoutDashboard,
  Clock,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { getVisitedStores, VisitedStoreRecord } from '../lib/customerActivity';

const faqs = [
  {
    q: 'Apakah TokoWA benar-benar gratis dan tanpa komisi?',
    a: 'Ya. Anda bisa membuat toko, mengunggah katalog produk, dan menerima pesanan langsung ke WhatsApp tanpa potongan komisi per transaksi.',
  },
  {
    q: 'Pembayaran dari pembeli masuk ke mana?',
    a: 'Pembayaran langsung diurus antara Anda dan pembeli melalui WhatsApp (transfer bank, QRIS toko Anda sendiri, atau COD). TokoWA tidak menahan dana penjualan.',
  },
  {
    q: 'Apakah harus punya laptop untuk mengelola toko?',
    a: 'Tidak harus. Seluruh fitur dashboard—dari tambah produk, atur stok +/-, hingga cek rekap order—dirancang nyaman dipakai lewat browser HP maupun aplikasi PWA.',
  },
  {
    q: 'Bagaimana kalau saya sudah punya banyak produk di marketplace?',
    a: 'Anda bisa memanfaatkan fitur Impor Excel (.xlsx) untuk memasukkan banyak produk sekaligus tanpa perlu mengetik ulang satu per satu.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mounted, setMounted] = useState(false);
  const [recentStores, setRecentStores] = useState<VisitedStoreRecord[]>([]);
  const { user } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    setRecentStores(getVisitedStores());
  }, []);

  const isSellerLoggedIn = mounted && Boolean(user?.id);
  const sellerHref = !isSellerLoggedIn
    ? '/login'
    : user?.isAdmin
      ? '/admin'
      : user?.is_setup_complete
        ? '/dashboard'
        : '/setup';

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans selection:bg-primary-100 selection:text-primary-900">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-primary-100 bg-primary-50 shrink-0">
              <img src="/icons/icon-192.png" alt="Logo TokoWA" className="w-full h-full object-cover" />
            </div>
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-gray-900">TokoWA</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-gray-600">
            <Link href="/explore" className="text-primary-600 hover:text-primary-700 font-bold transition-colors">
              Explore Toko
            </Link>
            <a href="#cara-kerja" className="hover:text-primary-600 transition-colors">
              Cara Kerja
            </a>
            <a href="#fitur" className="hover:text-primary-600 transition-colors">
              Fitur Toko
            </a>
            <a href="#faq" className="hover:text-primary-600 transition-colors">
              Tanya Jawab
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/explore"
              className="md:hidden px-3 py-2 text-xs font-bold text-primary-700 bg-primary-50 rounded-xl transition-colors"
            >
              Explore
            </Link>
            {isSellerLoggedIn ? (
              <Link
                href={sellerHref}
                className="px-4 sm:px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition-colors inline-flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard Saya
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-gray-700 hover:text-primary-700 transition-colors"
                >
                  Masuk Penjual
                </Link>
                <Link
                  href="/login"
                  className="px-4 sm:px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition-colors"
                >
                  Buat Toko
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-gray-50/90 to-white pt-12 sm:pt-20 pb-16 sm:pb-24 px-4 sm:px-6 border-b border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 font-bold text-xs mb-6 border border-emerald-200">
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              Katalog Online + Order Masuk ke WhatsApp • 0% Komisi
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 tracking-tight leading-[1.12] mb-5">
              Punya Toko Online Sendiri,{' '}
              <span className="text-primary-600">Order Langsung ke WhatsApp.</span>
            </h1>

            <p className="text-base sm:text-lg text-gray-600 font-medium leading-relaxed max-w-2xl mx-auto mb-8">
              Pelanggan pilih produk, cek estimasi ongkir, dan tekan checkout dari link toko Anda. Rincian pesanan langsung masuk rapi ke WhatsApp Anda tanpa potongan biaya admin.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl mx-auto text-left mb-6">
              {/* Pintu Mode Pembeli */}
              <Link
                href="/explore"
                className="group bg-white hover:bg-primary-50/40 border border-gray-200 hover:border-primary-400 rounded-2xl p-4 sm:p-5 shadow-sm transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-primary-600 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-wider text-primary-700">
                      Mode Pembeli • Tanpa Login
                    </p>
                    <p className="text-sm sm:text-base font-extrabold text-gray-900 mt-0.5">
                      Cari Toko Terdekat
                    </p>
                    <p className="text-xs text-gray-500 font-medium mt-0.5">
                      Jelajahi kuliner &amp; produk UMKM di sekitar Anda
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              {/* Pintu Mode Penjual */}
              <Link
                href={sellerHref}
                className="group bg-primary-600 hover:bg-primary-700 border border-primary-600 rounded-2xl p-4 sm:p-5 shadow-md shadow-primary-600/20 text-white transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
                    {isSellerLoggedIn ? <LayoutDashboard className="w-5 h-5" /> : <Store className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-100">
                      {isSellerLoggedIn ? 'Sesi Seller Aktif' : 'Mode Penjual • Gratis'}
                    </p>
                    <p className="text-sm sm:text-base font-extrabold mt-0.5">
                      {isSellerLoggedIn ? 'Buka Dashboard Toko' : 'Buka / Kelola Toko'}
                    </p>
                    <p className="text-xs text-emerald-50 font-medium mt-0.5">
                      {isSellerLoggedIn
                        ? 'Kelola produk, pesanan & cetak QR meja'
                        : 'Buat etalase online & terima order ke WA'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </div>

            {/* Quick Resume for returning buyers */}
            {mounted && recentStores.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-500">
                  <Clock className="w-3.5 h-3.5 text-primary-600" />
                  Kunjungi lagi:
                </span>
                {recentStores.slice(0, 3).map((item) => (
                  <Link
                    key={item.slug}
                    href={`/${item.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-primary-50 border border-gray-200 hover:border-primary-300 rounded-full text-xs font-bold text-gray-700 hover:text-primary-700 transition-colors shadow-2xs"
                  >
                    <span>{item.storeName}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-semibold text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-600" /> Gratis tanpa biaya bulanan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-600" /> Pembayaran langsung ke rekening Anda
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-600" /> Bisa dikelola lewat HP
              </span>
            </div>
          </div>

          {/* Hero Image Showcase (Desktop & Mobile) */}
          <div className="mt-14 sm:mt-16 w-full max-w-6xl mx-auto px-1 sm:px-4 relative group">
            <div className="relative rounded-3xl overflow-hidden shadow-[0_24px_60px_-15px_rgba(0,0,0,0.18)] bg-white border border-gray-200">
              <div className="aspect-[16/10] sm:aspect-video relative">
                {/* Main Desktop Storefront Preview */}
                <img
                  src="/assets/showcase/dashboard.png"
                  alt="Tampilan Etalase TokoWA di Desktop"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/30 via-transparent to-transparent pointer-events-none" />

                {/* Floating Mobile Screens */}
                <div className="absolute -bottom-8 -right-6 w-[250px] hidden lg:block transform rotate-[-5deg] group-hover:rotate-0 transition-all duration-500 hover:z-20">
                  <div className="bg-white p-2 rounded-[2.2rem] shadow-2xl border-4 border-gray-900 overflow-hidden aspect-[9/19.5]">
                    <img
                      src="/assets/showcase/home.jpg"
                      alt="Tampilan Etalase TokoWA di HP"
                      className="w-full h-full object-cover object-top rounded-[1.7rem]"
                    />
                  </div>
                </div>

                <div className="absolute bottom-8 left-8 w-[220px] hidden xl:block transform rotate-[5deg] group-hover:rotate-0 transition-all duration-500 hover:z-20">
                  <div className="bg-white p-2 rounded-[2.2rem] shadow-2xl border-4 border-gray-900 overflow-hidden aspect-[9/19.5]">
                    <img
                      src="/assets/showcase/cart.jpg"
                      alt="Tampilan Keranjang dan Checkout WhatsApp di HP"
                      className="w-full h-full object-cover object-top rounded-[1.7rem]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Section */}
      <section id="cara-kerja" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-extrabold uppercase tracking-wider text-primary-600 mb-2">
            Cara Kerja
          </p>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Tiga langkah agar pembeli tidak lagi tanya harga satu per satu di chat.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Daftarkan Nama Toko & Nomor WA',
              desc: 'Isi email, nomor WhatsApp aktif toko, dan pilih nama link toko Anda seperti tokowa.id/nama-toko.',
            },
            {
              step: '02',
              title: 'Masukkan Produk & Atur Stok',
              desc: 'Tambahkan produk satu per satu atau impor massal lewat Excel. Stok bisa diubah cepat dengan tombol + / -.',
            },
            {
              step: '03',
              title: 'Bagikan Link di Bio & Terima Order',
              desc: 'Taruh link di bio Instagram, TikTok, profil WA, atau cetak QR Code untuk ditempel di meja kasir dan paket.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-gray-50 rounded-2xl p-6 sm:p-7 border border-gray-100">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary-600 text-white font-black text-xs mb-4">
                {item.step}
              </span>
              <h3 className="text-lg font-extrabold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed font-medium">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Merchant Dashboard Showcase */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 relative group">
            <div className="relative bg-white rounded-3xl p-2 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.14)] border border-gray-200 overflow-hidden">
              <img
                src="/assets/showcase/kelola%20produk.png"
                alt="Dashboard Kelola Produk TokoWA"
                className="w-full h-auto rounded-2xl object-cover object-top"
              />
            </div>

            {/* Floating Mobile Sidebar */}
            <div className="absolute -bottom-8 -left-6 w-44 hidden md:block z-20 transform rotate-[-3deg] group-hover:rotate-0 transition-all duration-500">
              <div className="bg-white p-1.5 rounded-[2rem] shadow-2xl border-4 border-gray-900 overflow-hidden aspect-[9/19.5]">
                <img
                  src="/assets/showcase/sidebar.jpg"
                  alt="Menu Navigasi Dashboard TokoWA di HP"
                  className="w-full h-full object-cover object-top rounded-[1.5rem]"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary-600 mb-2">
              Dashboard Penjual
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mb-4">
              Kelola produk dan stok dari HP maupun laptop.
            </h2>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed font-medium mb-6">
              Semua pengaturan toko disusun sederhana agar pemilik usaha bisa memperbarui katalog kapan saja tanpa perlu keahlian teknis.
            </p>

            <ul className="space-y-3 mb-7">
              {[
                'Tambah produk satuan atau impor daftar barang lewat file Excel',
                'Ubah stok cepat pakai tombol + / - dan pasang harga flash sale',
                'Atur status Buka atau Libur serta salin link etalase sekali klik',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-gray-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold text-sm transition-colors"
            >
              Masuk ke Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Details */}
      <section id="fitur" className="bg-gray-50 py-16 sm:py-24 px-4 sm:px-6 border-y border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary-600 mb-2">
              Fitur Utama Merchant
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Dirancang untuk alur jualan UMKM Indonesia sehari-hari.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: ShoppingBag,
                title: 'Keranjang Belanja & Promo',
                desc: 'Pembeli bisa memilih banyak varian, memasukkan kode kupon diskon, dan melihat total belanja sebelum kirim pesan.',
              },
              {
                icon: Truck,
                title: 'Estimasi Ongkir Otomatis',
                desc: 'Tentukan kota asal toko Anda agar ongkos kirim per kilogram otomatis dihitung saat pembeli mengisi tujuan pengiriman.',
              },
              {
                icon: Download,
                title: 'Impor & Export Excel (.xlsx)',
                desc: 'Pindahkan daftar produk dari file Excel tanpa input manual, serta unduh rekap klik order ke Excel kapan saja.',
              },
              {
                icon: Zap,
                title: 'Harga Flash Sale & Stok Cepat',
                desc: 'Pasang harga promo dengan batas waktu, serta kurangi atau tambah stok produk langsung dari daftar tanpa buka edit.',
              },
              {
                icon: QrCode,
                title: 'QR Code & Katalog PDF',
                desc: 'Unduh QR Code berlogo toko untuk kemasan paket atau cetak katalog produk dalam format PDF untuk dibagikan ke grup WA.',
              },
              {
                icon: MessageCircle,
                title: 'Template Chat & Testimoni',
                desc: 'Ubah format pesan pesanan sesuai kebutuhan Anda dan tampilkan ulasan chat pelanggan di halaman depan toko.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                  <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-gray-900 mb-2">{feat.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 sm:py-24 px-4 sm:px-6 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs font-extrabold uppercase tracking-wider text-primary-600 mb-2">
            Pertanyaan Umum
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Hal yang sering ditanyakan pemilik toko
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.q}
                className={`rounded-2xl border transition-colors ${
                  isOpen ? 'border-primary-300 bg-primary-50/30' : 'border-gray-200 bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4"
                >
                  <span className="font-bold text-sm sm:text-base text-gray-900">{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-primary-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm text-gray-600 font-medium leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 sm:px-6 pb-20">
        <div className="max-w-5xl mx-auto bg-gray-900 rounded-3xl p-8 sm:p-12 text-center text-white">
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-4">
            Siap merapikan katalog jualan WhatsApp Anda?
          </h2>
          <p className="text-sm sm:text-base text-gray-300 max-w-xl mx-auto mb-7 font-medium">
            Buat etalase toko Anda hari ini dan bagikan tautannya ke pelanggan tetap maupun media sosial.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#25D366] hover:bg-[#16A34A] text-white rounded-xl font-extrabold text-sm sm:text-base transition-colors"
          >
            Buat Toko Gratis Sekarang <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-gray-500 text-xs sm:text-sm font-medium">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-primary-600" />
            <span>© 2026 TokoWA. Untuk UMKM Indonesia.</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/explore" className="hover:text-primary-600 transition-colors font-semibold text-gray-700">
              Explore Toko Terdekat
            </Link>
            <Link href="/terms" className="hover:text-primary-600 transition-colors">
              Ketentuan Layanan
            </Link>
            <Link href="/privacy" className="hover:text-primary-600 transition-colors">
              Kebijakan Privasi
            </Link>
            <Link href="/delete-account" className="hover:text-primary-600 transition-colors">
              Hapus Akun
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
