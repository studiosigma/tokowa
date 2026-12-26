"use client";

import { use } from 'react';
import { MapPin, ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function LocationPage({ params }: { params: Promise<{ store_slug: string }> }) {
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

      <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mb-8">
          <MapPin className="w-8 h-8 text-red-500" />
        </div>
        
        <h1 className="text-3xl font-extrabold text-gray-900 mb-6">Lokasi Kami</h1>
        
        <div className="space-y-8">
          <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
             <h3 className="font-bold text-gray-900 mb-2">Alamat Utama</h3>
             <p className="text-gray-600 font-medium leading-relaxed">
               Jl. Kebon Jeruk No. 123, Jakarta Barat, Jakarta, Indonesia. <br/>
               Kode Pos: 11530
             </p>
          </div>

          <div className="relative aspect-video rounded-3xl overflow-hidden border border-gray-200 bg-gray-100 flex items-center justify-center group">
             {/* This is a placeholder for a real map. In a real app, you'd use a Google Maps embed or similar. */}
             <div className="text-center p-8">
                <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4 group-hover:scale-110 transition-transform duration-500" />
                <p className="text-gray-400 font-bold">Peta Interaktif Segera Hadir</p>
             </div>
             <div className="absolute inset-0 bg-gradient-to-t from-gray-900/10 to-transparent"></div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center pt-4">
             <a 
               href="https://maps.google.com" 
               target="_blank" 
               rel="noopener noreferrer"
               className="inline-flex items-center gap-2 px-8 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-colors"
             >
               Buka di Google Maps <ExternalLink className="w-4 h-4" />
             </a>
             <Link 
               href={`/${store_slug}/contact`}
               className="px-8 py-3 bg-white border border-gray-200 text-gray-900 rounded-xl font-bold hover:bg-gray-50 transition-colors"
             >
               Hubungi Admin
             </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
