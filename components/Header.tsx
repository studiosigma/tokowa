"use client";

import { Search, ShoppingCart, Store, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useCartStore } from '../store/useCartStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useSearchStore } from '../store/useSearchStore';
import { createClient } from '../lib/supabase/client';
import { useState, useEffect } from 'react';
import type { PublicStoreSummary } from '../lib/store/getStoreBySlug';

export default function Header({
  storeSlug,
  initialStore = null,
}: {
  storeSlug: string;
  initialStore?: PublicStoreSummary | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [fetchedStore, setFetchedStore] = useState<{ logo_url?: string | null; store_name?: string; is_verified?: boolean } | null>(initialStore);
  const { settings } = useSettingsStore();
  const totalItems = useCartStore((state) => state.getTotalItems());
  const toggleDrawer = useCartStore((state) => state.toggleDrawer);
  const orderModeByStore = useCartStore((state) => state.orderModeByStore);
  const tableNumberByStore = useCartStore((state) => state.tableNumberByStore);
  const isDineInMode =
    mounted &&
    Boolean(initialStore?.table_ordering_enabled) &&
    orderModeByStore[storeSlug] === 'dine-in' &&
    Boolean(tableNumberByStore[storeSlug]);
  const { searchQuery, setSearchQuery } = useSearchStore();
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
    if (initialStore) {
      setFetchedStore(initialStore);
      return;
    }

    // Fallback fetch only if server layout did not provide store data
    const fetchStoreLogo = async () => {
      try {
        const { data } = await supabase
          .from('stores')
          .select('logo_url, store_name, is_verified')
          .eq('slug', storeSlug)
          .maybeSingle();
        if (data) setFetchedStore(data);
      } catch {
        // silently fail — fallback to letter logo
      }
    };
    fetchStoreLogo();
  }, [storeSlug, supabase, initialStore]);
  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          {/* Left: Logo */}
          {(() => {
            // Resolve logo and name from multiple sources
            const resolvedLogoUrl = (mounted && storeSlug === settings.storeSlug && settings.logoUrl)
              ? settings.logoUrl
              : fetchedStore?.logo_url || '';
            const resolvedStoreName = (mounted && storeSlug === settings.storeSlug && settings.storeName)
              ? settings.storeName
              : fetchedStore?.store_name || storeSlug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
            const isVerified = initialStore
              ? Boolean(initialStore.is_verified)
              : fetchedStore
                ? Boolean(fetchedStore.is_verified)
                : mounted && storeSlug === settings.storeSlug && Boolean(settings.isVerified);

            return (
              <div className="flex-shrink-0 flex items-center">
                <Link href={`/${storeSlug}`} className="flex items-center gap-2.5 group">
                  {mounted && resolvedLogoUrl ? (
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden ring-2 ring-primary-100 shadow-md group-hover:ring-primary-300 group-hover:shadow-lg transition-all duration-300 flex-shrink-0">
                      <img src={resolvedLogoUrl} alt={resolvedStoreName} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-extrabold text-lg sm:text-xl shadow-md ring-2 ring-primary-100 group-hover:ring-primary-300 group-hover:shadow-lg group-hover:scale-105 transition-all duration-300 flex-shrink-0">
                      {resolvedStoreName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xl sm:text-2xl text-gray-900 tracking-tight hidden sm:block group-hover:text-primary-700 transition-colors duration-300">
                      {resolvedStoreName}
                    </span>
                    {mounted && isVerified && (
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500 fill-blue-500/10 hidden sm:block" />
                    )}
                  </div>
                </Link>
              </div>
            );
          })()}


          {/* Center: Search Bar (Hidden on Mobile, Expands on Desktop) */}
          <div className="flex-1 max-w-2xl px-8 hidden md:flex items-center justify-center">
            <div className="w-full relative group">
              <input 
                type="text" 
                placeholder="Cari produk..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 border-2 border-gray-100 rounded-full bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0 focus:border-primary-500 focus:bg-white transition-all duration-300"
              />
              <Search className="absolute left-4 top-3 h-5 w-5 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button 
              className="md:hidden p-2 text-gray-600 hover:text-primary-500 transition-colors"
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
            >
              <Search className="h-6 w-6" />
            </button>
            <div className="relative">
              <button 
                onClick={toggleDrawer}
                className="p-2 text-gray-600 hover:text-primary-500 transition-colors group"
              >
                <ShoppingCart className="h-6 w-6 group-hover:scale-110 transition-transform" />
              </button>
              {mounted && totalItems > 0 && (
                <span className="absolute top-0 right-0 bg-secondary-500 text-white text-[10px] font-extrabold rounded-full h-4 w-4 flex items-center justify-center translate-x-0.5 -translate-y-0.5 shadow-sm">
                  {totalItems}
                </span>
              )}
            </div>
            {!isDineInMode && (
              <Link 
                href="/"
                target="_blank"
                className="p-1 sm:p-1.5 flex items-center gap-2 border border-primary-200 bg-primary-50 rounded-full hover:bg-primary-100 hover:border-primary-300 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <div className="bg-primary-500 p-1.5 rounded-full text-white">
                  <Store className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <span className="text-xs sm:text-sm font-extrabold text-primary-700 pr-3 hidden sm:block">Buat TokoWA-mu!</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {isMobileSearchOpen && (
        <div className="md:hidden px-4 pb-4 animate-in slide-in-from-top-2">
          <div className="w-full relative group">
            <input 
              type="text" 
              placeholder="Cari produk..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              className="w-full pl-12 pr-4 py-2.5 border-2 border-gray-100 rounded-full bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0 focus:border-primary-500 focus:bg-white transition-all duration-300"
            />
            <Search className="absolute left-4 top-3 h-5 w-5 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
          </div>
        </div>
      )}
    </header>
  );
}
