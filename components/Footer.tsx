"use client";

import Link from 'next/link';
import { useSettingsStore } from '../store/useSettingsStore';
import { useCartStore } from '../store/useCartStore';
import { useState, useEffect } from 'react';
import { createClient } from '../lib/supabase/client';
import type { PublicStoreSummary } from '../lib/store/getStoreBySlug';

export default function Footer({
  storeSlug,
  initialStore = null,
}: {
  storeSlug: string;
  initialStore?: PublicStoreSummary | null;
}) {
  const [mounted, setMounted] = useState(false);
  const { settings } = useSettingsStore();
  const orderModeByStore = useCartStore((state) => state.orderModeByStore);
  const tableNumberByStore = useCartStore((state) => state.tableNumberByStore);
  const isDineInMode =
    mounted &&
    Boolean(initialStore?.table_ordering_enabled) &&
    orderModeByStore[storeSlug] === 'dine-in' &&
    Boolean(tableNumberByStore[storeSlug]);
  const [storeDescription, setStoreDescription] = useState(initialStore?.store_description || '');
  const [fetchedStoreName, setFetchedStoreName] = useState(initialStore?.store_name || '');
  const supabase = createClient();
  
  useEffect(() => {
    setMounted(true);
    if (initialStore) {
      setFetchedStoreName(initialStore.store_name || '');
      setStoreDescription(initialStore.store_description || '');
      return;
    }

    // Fallback fetch only if initialStore not provided
    const fetchStoreInfo = async () => {
      const { data } = await supabase
        .from('stores')
        .select('store_name, store_description')
        .eq('slug', storeSlug)
        .maybeSingle();

      if (data?.store_name) {
        setFetchedStoreName(data.store_name);
      }
      if (data?.store_description) {
        setStoreDescription(data.store_description);
      }
    };

    fetchStoreInfo();
  }, [storeSlug, supabase, initialStore]);

  const isOwner = mounted && storeSlug === settings.storeSlug;

  const storeName = (isOwner && settings.storeName)
     ? settings.storeName
     : fetchedStoreName || storeSlug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

  // Priority: DB value > owner's Zustand setting > empty
  const bio = storeDescription 
    || (isOwner ? settings.storeDescription : '') 
    || '';

  return (
    <footer className="bg-gray-50 border-t border-gray-100 mt-auto overflow-hidden">
      <div className="max-w-7xl mx-auto pt-16 pb-24 md:pb-12 px-6 sm:px-12 lg:px-16 relative">
        {/* Decorative background for footer */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 relative z-10">
          <div className="md:col-span-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-6">
              <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-primary-500/20">
                {storeName.charAt(0).toUpperCase()}
              </div>
              <span className="font-black text-2xl text-gray-900 tracking-tighter">
                {storeName}
              </span>
            </div>
            {bio && (
              <p className="text-sm text-gray-500 leading-relaxed max-w-sm mx-auto md:mx-0">
                {bio}
              </p>
            )}
            
            <div className="mt-8 flex justify-center md:justify-start gap-4">
               <div className="px-4 py-2 bg-white border border-gray-100 rounded-xl text-[10px] font-bold text-gray-400 uppercase tracking-widest shadow-sm">
                  Official Store
               </div>
               <div className="px-4 py-2 bg-white border border-gray-100 rounded-xl text-[10px] font-bold text-gray-400 uppercase tracking-widest shadow-sm">
                  Safe Checkout
               </div>
            </div>
          </div>
          
          {/* Side-by-side links on mobile */}
          <div className="grid grid-cols-2 md:contents gap-8">
            <div className="text-left">
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-6">Support</h3>
              <ul className="space-y-4">
                <li>
                  <Link href={`/${storeSlug}/how-to-order`} className="text-sm font-bold text-gray-600 hover:text-primary-600 transition-colors">Cara Order</Link>
                </li>
                <li>
                  <Link href={`/${storeSlug}/disclaimer`} className="text-sm font-bold text-gray-600 hover:text-primary-600 transition-colors">Disclaimer</Link>
                </li>
                <li>
                  <Link href={`/${storeSlug}/shipping-cost`} className="text-sm font-bold text-gray-600 hover:text-primary-600 transition-colors">Cek Ongkir</Link>
                </li>
              </ul>
            </div>

            <div className="text-left">
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-6">Get in Touch</h3>
              <ul className="space-y-4">
                <li>
                  <Link href={`/${storeSlug}/contact`} className="text-sm font-bold text-gray-600 hover:text-primary-600 transition-colors">Contact Us</Link>
                </li>
                <li>
                  <Link href={`/${storeSlug}/hours`} className="text-sm font-bold text-gray-600 hover:text-primary-600 transition-colors">Hours</Link>
                </li>
                <li>
                  <Link href={`/${storeSlug}/location`} className="text-sm font-bold text-gray-600 hover:text-primary-600 transition-colors">Location</Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-gray-200/50 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-2 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center">
            <span>&copy; {new Date().getFullYear()} {storeName}. Powered by TokoWA.</span>
            {!isDineInMode && (
              <>
                <Link href="/explore" className="text-primary-600 hover:underline">
                  Jelajahi Toko Terdekat
                </Link>
                <Link href="/login" className="text-gray-500 hover:text-gray-900">
                  Buka TokoWA
                </Link>
              </>
            )}
          </div>
          <div className="flex space-x-8 text-[11px] font-bold uppercase tracking-widest">
            <Link href={`/${storeSlug}/privacy`} className="text-gray-400 hover:text-gray-900 transition-colors">Privacy</Link>
            <Link href={`/${storeSlug}/terms`} className="text-gray-400 hover:text-gray-900 transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
