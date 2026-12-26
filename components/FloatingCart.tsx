"use client";

import { ShoppingCart } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useEffect, useState } from 'react';

export default function FloatingCart() {
  const [mounted, setMounted] = useState(false);
  const toggleDrawer = useCartStore((state) => state.toggleDrawer);
  const totalItems = useCartStore((state) => state.getTotalItems());

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  // Sembunyikan jika kosong
  if (totalItems === 0) return null;

  return (
    <button
      onClick={toggleDrawer}
      className="hidden md:block fixed bottom-6 right-6 md:bottom-8 md:right-8 z-[60] bg-primary-500 text-white p-4 rounded-full shadow-2xl hover:bg-primary-600 hover:scale-105 active:scale-95 transition-all duration-300"
    >
      <div className="relative">
        <ShoppingCart className="w-6 h-6 sm:w-7 sm:h-7" />
        <span className="absolute -top-3 -right-3 bg-secondary-500 text-white text-xs font-bold px-2 py-0.5 min-w-[20px] text-center rounded-full shadow-sm">
          {totalItems}
        </span>
      </div>
    </button>
  );
}
