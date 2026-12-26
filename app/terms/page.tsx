import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';

export const metadata = {
  title: 'Ketentuan Layanan — TokoWA',
  description: 'Syarat dan ketentuan penggunaan platform TokoWA.',
};

export default function PlatformTermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary-600 transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>

        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8 md:p-12 space-y-6">
          <div className="w-14 h-14 bg-primary-50 text-primary-600 rounded-2xl flex items-center justify-center">
            <FileText className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900">Ketentuan Layanan TokoWA</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
            Diperbarui: Desember 2026
          </p>

          <div className="space-y-5 text-sm md:text-base text-gray-600 leading-relaxed font-medium">
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">1. Ruang Lingkup Layanan</h2>
              <p>
                TokoWA menyediakan perangkat lunak etalase katalog online dan format pesanan ke WhatsApp. Seluruh transaksi pembayaran dan pengiriman berlangsung langsung antara penjual (merchant) dan pembeli tanpa potongan komisi dari TokoWA.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">2. Tanggung Jawab Merchant</h2>
              <p>
                Merchant bertanggung jawab penuh atas keaslian, legalitas, harga, stok, deskripsi, dan gambar produk yang ditampilkan. Konten terlarang, penipuan, atau barang ilegal dapat menyebabkan penonaktifan toko.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">3. Perubahan &amp; Penghentian Layanan</h2>
              <p>
                Kami berhak memperbarui fitur atau menyesuaikan kebijakan layanan untuk menjaga keamanan dan keandalan platform.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
