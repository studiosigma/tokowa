"use client";

import { useState } from 'react';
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
  Plus,
} from 'lucide-react';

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

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/login"
              className="px-4 py-2 text-xs sm:text-sm font-bold text-gray-700 hover:text-primary-700 transition-colors"
            >
              Masuk
            </Link>
            <Link
              href="/login"
              className="px-4 sm:px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition-colors"
            >
              Buat Toko
            </Link>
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

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-base shadow-md shadow-primary-600/20 transition-all active:scale-[0.98]"
              >
                Buat Toko Gratis <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#cara-kerja"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 rounded-xl font-bold text-base transition-colors"
              >
                Lihat Cara Kerja
              </a>
            </div>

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

          {/* Product Workflow Visual (Storefront -> WhatsApp Order) */}
          <div className="mt-12 sm:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left: Simulated Clean Storefront View */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden flex flex-col">
              <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                </div>
                <div className="bg-white border border-gray-200 rounded-lg px-3 py-1 text-[11px] font-semibold text-gray-500 truncate max-w-xs">
                  tokowa.id/kedai-dapur-umi
                </div>
                <span className="text-[10px] font-extrabold text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full">
                  Buka
                </span>
              </div>

              <div className="p-4 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-600 text-white font-black flex items-center justify-center text-sm shrink-0">
                      DU
                    </div>
                    <div>
                      <p className="font-extrabold text-sm text-gray-900">Kedai Dapur Umi</p>
                      <p className="text-xs text-gray-500">Sambal rumahan &amp; lauk siap saji • Jakarta</p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 text-[11px] font-bold border border-orange-100">
                    <Zap className="w-3 h-3" /> Promo Hari Ini
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="border border-gray-100 rounded-xl p-3.5 bg-gray-50/60 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded">Hemat 15%</span>
                      <p className="font-bold text-sm text-gray-900 mt-1">Sambal Roa Manado 200g</p>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-sm font-extrabold text-primary-600">Rp 34.000</span>
                        <span className="text-[11px] text-gray-400 line-through">Rp 40.000</span>
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center shrink-0">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="border border-gray-100 rounded-xl p-3.5 bg-gray-50/60 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">Stok 18 Unit</span>
                      <p className="font-bold text-sm text-gray-900 mt-1">Rendang Daging 250g</p>
                      <p className="text-sm font-extrabold text-primary-600 mt-0.5">Rp 55.000</p>
                    </div>
                    <span className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center shrink-0">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                <div className="bg-primary-600 text-white rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>2 item di keranjang • Rp 89.000</span>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-white text-primary-700 font-extrabold text-xs shrink-0">
                    Checkout WA
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Authentic WhatsApp Result */}
            <div className="lg:col-span-5 bg-[#EFEAE2] rounded-2xl border border-gray-200 shadow-lg overflow-hidden flex flex-col">
              <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center font-black text-xs text-white">
                    WA
                  </div>
                  <div>
                    <p className="text-xs font-extrabold leading-tight">WhatsApp Admin Toko</p>
                    <p className="text-[10px] text-emerald-100">Pesanan otomatis terformat</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold bg-white/15 px-2 py-0.5 rounded-full">
                  Masuk ke HP Anda
                </span>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center">
                <div className="bg-[#DCF8C6] border border-[#bfe6a4] rounded-2xl rounded-tr-sm p-4 shadow-sm text-gray-900 space-y-2">
                  <p className="text-xs font-extrabold">*Pesanan Baru via Website*</p>
                  <p className="text-[11px] text-gray-500">------------------------------</p>
                  <div className="text-xs space-y-1 font-medium">
                    <p>• 1x Sambal Roa Manado 200g — Rp 34.000</p>
                    <p>• 1x Rendang Daging 250g — Rp 55.000</p>
                    <p className="text-emerald-800">• Ongkir JNE REG (Jakarta): Rp 11.000</p>
                  </div>
                  <p className="text-[11px] text-gray-500">------------------------------</p>
                  <p className="text-xs font-extrabold">*Total: Rp 100.000*</p>
                  <p className="text-xs">Mohon infokan rekening/QRIS untuk transfer, terima kasih!</p>
                  <div className="flex justify-end text-[10px] font-bold text-emerald-800/70">
                    <span>14:32 ✓✓</span>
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
