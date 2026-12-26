"use client";

import { Home, LayoutGrid, Tag, MessageCircle, ShoppingCart } from 'lucide-react';
import { useState, useEffect } from 'react';
import { createClient } from '../lib/supabase/client';
import { useSearchStore } from '../store/useSearchStore';
import { useCartStore } from '../store/useCartStore';
import type { PublicStoreSummary } from '../lib/store/getStoreBySlug';

export default function BottomNav({
  storeSlug,
  initialStore = null,
}: {
  storeSlug: string;
  initialStore?: PublicStoreSummary | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [waNumber, setWaNumber] = useState(initialStore?.whatsapp_number || '');
  const { setActiveCategory } = useSearchStore();
  const totalItems = useCartStore((state) => state.getTotalItems());
  const toggleDrawer = useCartStore((state) => state.toggleDrawer);
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
    if (initialStore?.whatsapp_number) {
      setWaNumber(initialStore.whatsapp_number);
      return;
    }

    const fetchStoreWA = async () => {
      const { data } = await supabase
        .from('stores')
        .select('whatsapp_number')
        .eq('slug', storeSlug)
        .maybeSingle();
      if (data) setWaNumber(data.whatsapp_number);
    };
    fetchStoreWA();
  }, [storeSlug, supabase, initialStore]);

  if (!mounted) return null;

  const handleGoHome = () => {
    setActiveCategory('Semua');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollToPromo = () => {
    setActiveCategory('Promo');
    const el = document.getElementById('category-bar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navItems = [
    {
      label: 'Beranda',
      icon: Home,
      type: 'default' as const,
      action: handleGoHome,
    },
    {
      label: 'Kategori',
      icon: LayoutGrid,
      type: 'default' as const,
      action: () => {
        const el = document.getElementById('category-bar');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    },
    {
      label: 'Keranjang',
      icon: ShoppingCart,
      type: 'cart' as const,
      action: toggleDrawer,
    },
    {
      label: 'Promo',
      icon: Tag,
      type: 'default' as const,
      action: handleScrollToPromo,
    },
    {
      label: 'Chat WA',
      icon: MessageCircle,
      type: 'wa' as const,
      action: () => {
        const phone = waNumber.replace(/\D/g, '');
        const formattedPhone = phone.startsWith('0') ? '62' + phone.substring(1) : phone;
        window.open(
          `https://wa.me/${formattedPhone}?text=${encodeURIComponent('Halo Admin, saya ingin bertanya tentang produk di toko ini.')}`,
          '_blank'
        );
      },
    },
  ];

  return (
    <nav className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[94%] max-w-md bg-white/95 backdrop-blur-xl border border-gray-100 shadow-[0_20px_50px_rgba(0,0,0,0.15)] rounded-[2rem] px-2 py-1.5 transition-all duration-500 animate-in slide-in-from-bottom-10">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isWA = item.type === 'wa';
          const isCart = item.type === 'cart';

          return (
            <button
              key={item.label}
              onClick={item.action}
              className="relative flex flex-col items-center justify-center gap-1 w-full h-full group active:scale-90 transition-all duration-200"
            >
              <div
                className={`relative p-2 rounded-2xl transition-colors ${
                  isCart
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-500/25'
                    : isWA
                      ? 'bg-green-50 text-green-600'
                      : 'group-hover:bg-gray-100/70 text-gray-400'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-all duration-200 ${
                    isCart
                      ? 'text-white'
                      : isWA
                        ? 'text-green-600'
                        : 'group-hover:text-primary-500'
                  }`}
                />
                {isCart && totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-secondary-500 text-white text-[10px] font-black rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center shadow ring-2 ring-white">
                    {totalItems}
                  </span>
                )}
              </div>
              <span
                className={`text-[9px] font-black uppercase tracking-tighter transition-all duration-200 ${
                  isCart
                    ? 'text-primary-600'
                    : isWA
                      ? 'text-green-700'
                      : 'text-gray-400 group-hover:text-primary-600 opacity-85'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
