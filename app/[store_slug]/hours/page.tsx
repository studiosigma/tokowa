"use client";

import { use } from 'react';
import { Clock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function HoursPage({ params }: { params: Promise<{ store_slug: string }> }) {
  const { store_slug } = use(params);

  const schedule = [
    { day: "Senin", hours: "08:00 - 20:00" },
    { day: "Selasa", hours: "08:00 - 20:00" },
    { day: "Rabu", hours: "08:00 - 20:00" },
    { day: "Kamis", hours: "08:00 - 20:00" },
    { day: "Jumat", hours: "08:00 - 20:00" },
    { day: "Sabtu", hours: "09:00 - 17:00" },
    { day: "Minggu", hours: "Libur (Hanya Chat)" },
  ];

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
          <Clock className="w-8 h-8 text-primary-500" />
        </div>
        
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Jam Operasional</h1>
        <p className="text-gray-500 font-medium mb-8">Kami siap melayani pesanan Anda pada jadwal berikut:</p>
        
        <div className="space-y-3">
          {schedule.map((item, index) => (
            <div 
              key={index} 
              className={`flex justify-between items-center p-4 rounded-2xl ${
                item.day === "Minggu" ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-700'
              }`}
            >
               <span className="font-bold">{item.day}</span>
               <span className="font-semibold">{item.hours}</span>
            </div>
          ))}
        </div>

        <div className="mt-10 p-6 bg-primary-50 rounded-2xl border border-primary-100 flex flex-col items-center text-center">
           <p className="text-sm font-bold text-primary-700 mb-4">
             Diluar jam operasional, Anda tetap bisa melakukan checkout. Order akan diproses pada hari kerja berikutnya.
           </p>
           <Link 
             href={`/${store_slug}`}
             className="px-8 py-3 bg-primary-500 text-white rounded-xl font-bold hover:bg-primary-600 transition-colors"
           >
             Belanja Sekarang
           </Link>
        </div>
      </div>
    </div>
  );
}
