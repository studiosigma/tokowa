import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Kebijakan Privasi — TokoWA',
  description: 'Kebijakan privasi platform TokoWA untuk merchant dan pembeli.',
};

export default function PlatformPrivacyPage() {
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
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900">Kebijakan Privasi TokoWA</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
            Diperbarui: Desember 2026
          </p>

          <div className="space-y-5 text-sm md:text-base text-gray-600 leading-relaxed font-medium">
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">1. Informasi yang Kami Kumpulkan</h2>
              <p>
                Saat Anda mendaftar sebagai merchant TokoWA, kami menyimpan alamat email untuk autentikasi akun, nomor WhatsApp operasional toko untuk mengarahkan checkout pembeli, serta data toko, produk, dan gambar yang Anda unggah.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">2. Penggunaan Data</h2>
              <p>
                Data digunakan semata-mata untuk mengoperasikan etalase toko online Anda, menyusun ringkasan analitik pesanan, serta mengirim notifikasi pembaruan layanan. Kami tidak menjual atau menyewakan data pengguna kepada pihak ketiga.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">3. Penyimpanan &amp; Keamanan</h2>
              <p>
                Seluruh data akun, database, dan file gambar dikelola melalui infrastruktur terenkripsi (HTTPS dan Row Level Security) sehingga hanya pemilik toko yang berhak mengelola data tokonya sendiri.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-2">4. Hak Penghapusan Akun &amp; Data</h2>
              <p>
                Anda berhak meminta penghapusan akun serta seluruh data toko dan produk Anda kapan saja melalui halaman{' '}
                <Link href="/delete-account" className="text-primary-600 font-bold hover:underline">
                  Penghapusan Akun
                </Link>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
