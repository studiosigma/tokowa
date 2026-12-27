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
  Zap,
  ChevronDown,
  Compass,
  LayoutDashboard,
  Clock,
  SlidersHorizontal,
  MapPin,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { createClient } from '../lib/supabase/client';
import { isMockMode, isSupabaseConfigured } from '../lib/env';
import { getVisitedStores, VisitedStoreRecord } from '../lib/customerActivity';

const faqs = [
  {
    q: 'Apakah TokoWA benar-benar gratis dan tanpa komisi?',
    a: 'Ya. Anda bisa membuat toko, mengunggah katalog lengkap dengan varian menu, dan menerima pesanan langsung ke WhatsApp tanpa potongan komisi per transaksi.',
  },
  {
    q: 'Apakah pembeli wajib daftar akun atau login untuk memesan?',
    a: 'Tidak perlu. Pembeli cukup membuka link etalase Anda atau memindai QR Code meja dari browser HP, memilih menu beserta varian dan catatan, lalu mengirim order ke WhatsApp.',
  },
  {
    q: 'Apakah cocok untuk kafe, kedai kuliner, maupun toko online biasa?',
    a: 'Sangat cocok. Tersedia mode Order Meja QR untuk pelanggan makan di tempat (?meja=XX) sekaligus mode belanja online standar dengan estimasi ongkir per kilogram.',
  },
  {
    q: 'Pembayaran dari pembeli masuk ke mana?',
    a: 'Pembayaran langsung diurus antara Anda dan pembeli melalui WhatsApp (transfer bank, QRIS toko Anda sendiri, bayar di kasir, atau COD). TokoWA tidak menahan dana penjualan.',
  },
  {
    q: 'Apakah harus punya laptop untuk mengelola toko?',
    a: 'Tidak harus. Seluruh fitur dashboard—mulai dari atur stok + / -, varian harga, jam operasional, cetak QR meja, hingga rekap order—nyaman dipakai dari HP maupun laptop.',
  },
  {
    q: 'Bagaimana kalau saya sudah punya banyak produk di marketplace?',
    a: 'Anda dapat memanfaatkan fitur Impor Excel (.xlsx) untuk memasukkan banyak produk sekaligus, lalu mengaturnya atau mengekspor katalog ke PDF siap bagikan.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mounted, setMounted] = useState(false);
  const [recentStores, setRecentStores] = useState<VisitedStoreRecord[]>([]);
  const [activeStoreLabel, setActiveStoreLabel] = useState('');
  const { user, login, logout } = useAuthStore();
  const storeNameSetting = useSettingsStore((state) => state.settings.storeName);

  useEffect(() => {
    setMounted(true);
    setRecentStores(getVisitedStores());

    let cancelled = false;
    const syncSession = async () => {
      if (isMockMode() || !isSupabaseConfigured()) return;
      if (useAuthStore.getState().originalAdminUser) return;

      try {
        const supabase = createClient();
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (cancelled) return;

        if (!authUser) {
          if (useAuthStore.getState().user) {
            logout();
          }
          return;
        }

        const [storeRes, adminRes] = await Promise.all([
          supabase
            .from('stores')
            .select('id, slug, store_name')
            .eq('owner_id', authUser.id)
            .maybeSingle(),
          supabase
            .from('admin_users')
            .select('id')
            .eq('user_id', authUser.id)
            .maybeSingle(),
        ]);

        if (cancelled) return;

        const isAdmin = Boolean(adminRes.data);
        const store = storeRes.data;

        login({
          id: authUser.id,
          email: authUser.email,
          phone: authUser.user_metadata?.whatsapp_number,
          is_setup_complete: Boolean(store) || isAdmin,
          isAdmin,
          store_id: store?.id,
        });

        if (store?.store_name) {
          setActiveStoreLabel(store.store_name);
        }
      } catch {
        // Ignore transient network errors during silent session check
      }
    };

    syncSession();
    return () => {
      cancelled = true;
    };
  }, [login, logout]);

  const isSellerLoggedIn = mounted && Boolean(user?.id);
  const sellerHref = !isSellerLoggedIn
    ? '/login'
    : user?.isAdmin
      ? '/admin'
      : user?.is_setup_complete
        ? '/dashboard'
        : '/setup';
  const resolvedSellerBannerLabel = activeStoreLabel || (user?.is_setup_complete ? storeNameSetting : '');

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

      {/* Quick-Resume Strip (Only visible when Seller/Admin session is active) */}
      {isSellerLoggedIn && (
        <div className="bg-emerald-50 border-b border-emerald-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-emerald-950 font-semibold min-w-0">
              <span className="w-2 h-2 rounded-full bg-primary-600 animate-pulse shrink-0" />
              <span className="truncate">
                {user?.isAdmin
                  ? `Masuk sebagai Super Admin (${user.email})`
                  : resolvedSellerBannerLabel && resolvedSellerBannerLabel !== 'Mock Store'
                    ? `Sesi penjual aktif • ${resolvedSellerBannerLabel}`
                    : `Sesi penjual aktif (${user?.email || 'Penjual TokoWA'})`}
              </span>
            </div>
            <Link
              href={sellerHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white font-extrabold rounded-xl text-xs transition-colors shrink-0 shadow-xs"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              {user?.isAdmin
                ? 'Buka Panel Admin'
                : user?.is_setup_complete
                  ? 'Lanjut ke Dashboard Toko Saya'
                  : 'Lanjutkan Pengaturan Toko'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-gray-50/90 to-white pt-12 sm:pt-20 pb-16 sm:pb-24 px-4 sm:px-6 border-b border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 font-bold text-xs mb-6 border border-emerald-200">
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              Jualan Online, Order Meja QR &amp; Explore UMKM • 0% Komisi
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 tracking-tight leading-[1.12] mb-5">
              Punya Toko Online Sendiri,{' '}
              <span className="text-primary-600">Order Langsung ke WhatsApp.</span>
            </h1>

            <p className="text-base sm:text-lg text-gray-600 font-medium leading-relaxed max-w-2xl mx-auto mb-8">
              Pelanggan pilih produk lengkap dengan varian &amp; catatan per menu, cek estimasi ongkir atau scan QR meja, lalu kirim pesanan rapi ke WhatsApp Anda tanpa biaya komisi.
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
                <CheckCircle2 className="w-4 h-4 text-primary-600" /> Gratis &amp; 0% komisi transaksi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-600" /> Mendukung kirim paket &amp; QR Order Meja
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-600" /> Pembeli pesan tanpa wajib login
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
              title: 'Atur Profil, Kategori & Mode Usaha',
              desc: 'Isi nama toko, link etalase Anda, nomor WhatsApp aktif, pilih kategori usaha, lalu tentukan apakah memakai Order Meja QR.',
            },
            {
              step: '02',
              title: 'Upload Produk, Varian & Jadwal Buka',
              desc: 'Tambahkan produk atau impor via Excel, pasang pilihan varian (Ukuran/Gula/Dressing), harga Flash Sale, serta jam operasional WIB.',
            },
            {
              step: '03',
              title: 'Bagikan Link, Cetak QR & Terima Order',
              desc: 'Bagikan link ke bio IG/status WA, cetak kartu QR meja/katalog PDF, dan tampilkan toko Anda di direktori Explore UMKM Terdekat.',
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
                'Kelola produk, opsi varian harga, stok + / -, dan promo Flash Sale dalam satu layar',
                'Aktifkan Mode Order Meja QR siap cetak (PDF) maupun Explore UMKM Terdekat by GPS',
                'Atur jam operasional WIB, kode kupon promo, katalog PDF, dan pantau riwayat order masuk',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-gray-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Link
              href={sellerHref}
              className="inline-flex items-center gap-2 px-5 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold text-sm transition-colors"
            >
              {isSellerLoggedIn ? 'Buka Dashboard Toko' : 'Masuk ke Dashboard'} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Details */}
      <section id="fitur" className="bg-gray-50 py-16 sm:py-24 px-4 sm:px-6 border-y border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary-600 mb-2">
              Fitur Lengkap TokoWA
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Satu platform untuk jualan online, kafe &amp; kedai kuliner, hingga pencarian pelanggan sekitar.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: SlidersHorizontal,
                title: 'Varian Menu & Catatan Per Item',
                desc: 'Pembeli bisa memilih ukuran cup/pakaian, tingkat gula, level es, atau dressing beserta catatan khusus sebelum masuk keranjang.',
              },
              {
                icon: QrCode,
                title: 'Self-Order QR Meja (Dine-In)',
                desc: 'Cetak kartu QR bernomor meja dalam format PDF siap potong. Pelanggan scan di meja lalu checkout ke WhatsApp tanpa isi alamat ongkir.',
              },
              {
                icon: MapPin,
                title: 'Explore Toko UMKM Terdekat',
                desc: 'Pelanggan sekitar bisa menemukan toko Anda lewat radius GPS (3–10 km), kota, dan kategori usaha, lengkap dengan Toko Favorit & Riwayat Order.',
              },
              {
                icon: ShoppingBag,
                title: 'Keranjang, Kupon & Estimasi Ongkir',
                desc: 'Mendukung kode kupon diskon toko (persen/nominal), cek ongkos kirim otomatis per kg, serta jam operasional toko dinamis (WIB).',
              },
              {
                icon: Download,
                title: 'Katalog PDF & Impor/Export Excel',
                desc: 'Impor massal daftar barang dari .xlsx, cetak katalog PDF 2 kolom siap bagikan ke grup WA, dan unduh rekap order ke Excel.',
              },
              {
                icon: Zap,
                title: 'Flash Sale, Stok Cepat & Template WA',
                desc: 'Atur harga promo ber-timer, tambah/kurangi stok instan, tampilkan testimoni pelanggan, dan sesuaikan format pesan order WhatsApp.',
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
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={sellerHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#25D366] hover:bg-[#16A34A] text-white rounded-xl font-extrabold text-sm sm:text-base transition-colors"
            >
              {isSellerLoggedIn ? 'Buka Dashboard Toko' : 'Buat Toko Gratis Sekarang'} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/explore"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl font-bold text-sm sm:text-base transition-colors"
            >
              <Compass className="w-4 h-4" />
              Jelajahi Toko Terdekat
            </Link>
          </div>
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
