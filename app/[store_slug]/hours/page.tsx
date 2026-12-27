import { Clock, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { getStoreBySlug } from '../../../lib/store/getStoreBySlug';
import { getTodayOperatingSummary } from '../../../lib/operatingHours';

export const dynamic = 'force-dynamic';

export default async function HoursPage({
  params,
}: {
  params: Promise<{ store_slug: string }>;
}) {
  const { store_slug } = await params;
  const store = await getStoreBySlug(store_slug);
  const isStoreActive = store ? store.is_active !== false : true;
  const summary = getTodayOperatingSummary(store?.operating_hours, isStoreActive);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link
        href={`/${store_slug}`}
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary-600 transition-colors mb-8 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Kembali ke Toko
      </Link>

      <div className="bg-white p-6 sm:p-8 md:p-12 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center">
            <Clock className="w-8 h-8 text-primary-600" />
          </div>

          <div
            className={`px-4 py-2 rounded-2xl text-xs font-extrabold border flex items-center gap-2 ${
              !isStoreActive
                ? 'bg-red-50 text-red-700 border-red-200'
                : summary.isOpenNow
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                !isStoreActive
                  ? 'bg-red-500'
                  : summary.isOpenNow
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-amber-500'
              }`}
            />
            {!isStoreActive
              ? 'Toko Sedang Libur Sementara'
              : summary.isOpenNow
                ? `Sedang Buka (${summary.todayHoursText})`
                : `Di Luar Jam Buka • Hari ini: ${summary.todayHoursText}`}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            Jam Operasional {store?.store_name || 'Toko'}
          </h1>
          {store?.is_verified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Terverifikasi
            </span>
          )}
        </div>
        <p className="text-gray-500 font-medium mb-8 text-sm sm:text-base">
          Jadwal layanan pesanan reguler (dalam Waktu Indonesia Barat / WIB):
        </p>

        <div className="space-y-3">
          {summary.schedule.map((item) => {
            const isToday = item.day === summary.todayDay;
            const is24Hours = item.open === '00:00' && item.close === '23:59';
            const hoursLabel = !item.is_open
              ? 'Libur / Tutup'
              : is24Hours
                ? 'Buka 24 Jam'
                : `${item.open} - ${item.close} WIB`;

            return (
              <div
                key={item.day}
                className={`flex justify-between items-center p-4 rounded-2xl border transition-colors ${
                  !item.is_open
                    ? 'bg-red-50/70 text-red-700 border-red-100'
                    : isToday
                      ? 'bg-primary-50/80 text-gray-900 border-primary-300 shadow-xs'
                      : 'bg-gray-50 text-gray-700 border-gray-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-bold">{item.day}</span>
                  {isToday && (
                    <span className="px-2 py-0.5 rounded-full bg-primary-600 text-white text-[10px] font-black uppercase tracking-wider">
                      Hari Ini
                    </span>
                  )}
                </div>
                <span className="font-semibold text-sm sm:text-base">{hoursLabel}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-10 p-6 bg-primary-50 rounded-2xl border border-primary-100 flex flex-col items-center text-center">
          <p className="text-sm font-bold text-primary-800 mb-4">
            {isStoreActive
              ? 'Di luar jam operasional, Anda tetap dapat membuat pesanan dan chat akan diproses saat toko kembali buka.'
              : 'Toko sedang libur sementara. Silakan kembali nanti untuk melakukan checkout.'}
          </p>
          <Link
            href={`/${store_slug}`}
            className="px-8 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors"
          >
            Lihat Katalog Produk
          </Link>
        </div>
      </div>
    </div>
  );
}
