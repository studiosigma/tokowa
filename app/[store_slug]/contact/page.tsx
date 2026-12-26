"use client";

import { use, useEffect, useState } from 'react';
import { MessageCircle, ArrowLeft, Phone, Store } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '../../../lib/supabase/client';

export default function ContactPage({ params }: { params: Promise<{ store_slug: string }> }) {
  const { store_slug } = use(params);
  const supabase = createClient();
  const [storeInfo, setStoreInfo] = useState<{ store_name?: string; whatsapp_number?: string; store_description?: string } | null>(null);

  useEffect(() => {
    const fetchStore = async () => {
      const { data } = await supabase
        .from('stores')
        .select('store_name, whatsapp_number, store_description')
        .eq('slug', store_slug)
        .maybeSingle();
      if (data) setStoreInfo(data);
    };
    fetchStore();
  }, [store_slug, supabase]);

  const rawPhone = (storeInfo?.whatsapp_number || '').replace(/\D/g, '');
  const formattedPhone = rawPhone.startsWith('0') ? '62' + rawPhone.substring(1) : rawPhone;
  const storeName =
    storeInfo?.store_name ||
    store_slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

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
        <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mb-8">
          <MessageCircle className="w-8 h-8 text-green-600" />
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-3">Hubungi {storeName}</h1>
        <p className="text-gray-500 font-medium mb-8">
          {storeInfo?.store_description || 'Butuh bantuan mengenai produk, ketersediaan stok, atau status pesanan? Hubungi admin toko kami secara langsung.'}
        </p>

        <div className="space-y-4">
          <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100">
                <Phone className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">WhatsApp Resmi</p>
                <p className="text-base font-extrabold text-gray-900">
                  {formattedPhone ? `+${formattedPhone}` : 'Belum tersedia'}
                </p>
              </div>
            </div>

            {formattedPhone ? (
              <a
                href={`https://wa.me/${formattedPhone}?text=${encodeURIComponent(`Halo Admin ${storeName}, saya ingin bertanya mengenai produk di toko Anda.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl transition-colors shadow-md"
              >
                <MessageCircle className="w-5 h-5" />
                Chat via WhatsApp
              </a>
            ) : (
              <Link
                href={`/${store_slug}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gray-900 text-white font-bold rounded-xl"
              >
                <Store className="w-4 h-4" />
                Lihat Katalog
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
