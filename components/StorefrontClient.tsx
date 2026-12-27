"use client";

import { useState, useEffect, useMemo } from 'react';
import { Plus, Minus, Image as ImageIcon, Flame, Store as StoreIcon, X, Check, LayoutDashboard, ArrowUpDown, RotateCcw, UtensilsCrossed, Layers, MessageSquare, Clock, CheckCircle2, Heart } from 'lucide-react';
import Countdown from 'react-countdown';
import Link from 'next/link';
import { useCartStore, getCartItemKey } from '../store/useCartStore';
import { useSearchStore } from '../store/useSearchStore';
import { useAuthStore } from '../store/useAuthStore';
import { useFeedbackStore } from '../store/useFeedbackStore';
import {
  normalizeVariantGroups,
  getDefaultSelectedVariants,
  computeVariantExtra,
  buildCartItemKey,
  SelectedCartVariant,
} from '../lib/variants';
import { getTodayOperatingSummary } from '../lib/operatingHours';
import { recordVisitedStore, isStoreFavorited, toggleFavoriteStore } from '../lib/customerActivity';
import TestimonialSlider from './TestimonialSlider';

const formatRupiah = (number: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

export default function StorefrontClient({ storeData, initialProducts }: { storeData: any, initialProducts: any[] }) {
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalSelectedVariants, setModalSelectedVariants] = useState<Record<string, SelectedCartVariant>>({});
  const [modalNote, setModalNote] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'best_seller' | 'cheapest' | 'expensive' | 'discount'>('default');
  const [mountedClient, setMountedClient] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const cartItems = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.addToCart);
  const decrementOrRemove = useCartStore((state) => state.decrementOrRemove);
  const openCartDrawer = useCartStore((state) => state.openDrawer);
  const setActiveStore = useCartStore((state) => state.setActiveStore);
  const tableNumberByStore = useCartStore((state) => state.tableNumberByStore);
  const orderModeByStore = useCartStore((state) => state.orderModeByStore);
  const setStoreTableNumber = useCartStore((state) => state.setStoreTableNumber);
  const setStoreOrderMode = useCartStore((state) => state.setStoreOrderMode);
  const { searchQuery, setSearchQuery, activeCategory, setActiveCategory } = useSearchStore();
  const { user } = useAuthStore();
  const showToast = useFeedbackStore((state) => state.showToast);

  const tableOrderingEnabled = Boolean(storeData?.table_ordering_enabled);
  const activeTableNumber = storeData?.slug ? tableNumberByStore[storeData.slug] || '' : '';
  const activeOrderMode = storeData?.slug ? orderModeByStore[storeData.slug] || 'delivery' : 'delivery';

  useEffect(() => {
    setMountedClient(true);
  }, []);

  useEffect(() => {
    if (!storeData?.slug) return;
    setActiveStore(storeData.slug);

    recordVisitedStore({
      slug: storeData.slug,
      storeName: storeData.store_name || storeData.slug,
      logoUrl: storeData.logo_url || null,
      storeCategory: storeData.store_category || null,
    });
    setIsFavorite(isStoreFavorited(storeData.slug));

    if (!tableOrderingEnabled) {
      setStoreOrderMode(storeData.slug, 'delivery');
      return;
    }

    if (typeof window !== 'undefined') {
      const tableParam = new URLSearchParams(window.location.search).get('meja');
      if (tableParam && tableParam.trim()) {
        const sanitizedTable = tableParam.trim().slice(0, 24);
        setStoreTableNumber(storeData.slug, sanitizedTable);
        setStoreOrderMode(storeData.slug, 'dine-in');
      }
    }
  }, [
    storeData?.slug,
    storeData?.store_name,
    storeData?.logo_url,
    storeData?.store_category,
    tableOrderingEnabled,
    setActiveStore,
    setStoreTableNumber,
    setStoreOrderMode,
  ]);

  const storeName = storeData.store_name;
  const isStoreActive = storeData.is_active !== false;

  const isActiveFlashSale = (product: any) =>
    Boolean(product.discount_price && product.discount_until && new Date(product.discount_until) > new Date());

  const getEffectivePrice = (product: any) =>
    isActiveFlashSale(product) ? Number(product.discount_price) : Number(product.price);

  const getDiscountPercent = (product: any) => {
    if (!isActiveFlashSale(product) || !product.price || product.discount_price >= product.price) return 0;
    return Math.round(((product.price - product.discount_price) / product.price) * 100);
  };
  
  // Check if there are any active promos and rank top best sellers (>= 3 orders)
  const hasPromos = initialProducts.some(isActiveFlashSale);

  const topBestSellerIds = useMemo(() => {
    const ranked = initialProducts
      .filter((p) => (Number(p.sold_count) || 0) >= 3)
      .sort((a, b) => (Number(b.sold_count) || 0) - (Number(a.sold_count) || 0))
      .slice(0, 3)
      .map((p) => String(p.id));
    return new Set(ranked);
  }, [initialProducts]);

  const dynamicCategories = ['Semua'];
  if (topBestSellerIds.size > 0) dynamicCategories.push('Terlaris');
  if (hasPromos) dynamicCategories.push('Promo');
  dynamicCategories.push(...Array.from(new Set(initialProducts.map(p => p.category).filter(Boolean))));

  const filteredProducts = useMemo(() => {
    const filtered = initialProducts.filter(p => {
      const isPromo = isActiveFlashSale(p);
      const isBestSeller = topBestSellerIds.has(String(p.id));
      
      const matchesCategory = activeCategory === 'Semua'
        || (activeCategory === 'Terlaris' && isBestSeller)
        || (activeCategory === 'Promo' && isPromo)
        || p.category === activeCategory;
        
      const matchesSearch = (p.name || '').toLowerCase().includes((searchQuery || '').toLowerCase());
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'best_seller') {
      return [...filtered].sort((a, b) => (Number(b.sold_count) || 0) - (Number(a.sold_count) || 0));
    }
    if (sortBy === 'cheapest') {
      return [...filtered].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'expensive') {
      return [...filtered].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    if (sortBy === 'discount') {
      return [...filtered].sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
    }
    return filtered;
  }, [initialProducts, activeCategory, searchQuery, sortBy, topBestSellerIds]);

  const getProductCartQty = (productId: string | number) => {
    return cartItems
      .filter((item) => String(item.id) === String(productId))
      .reduce((sum, item) => sum + item.quantity, 0);
  };

  const openProductModal = (product: any) => {
    setModalQty(1);
    const groups = normalizeVariantGroups(product.variants);
    const defaults = getDefaultSelectedVariants(groups);
    const initialMap: Record<string, SelectedCartVariant> = {};
    defaults.forEach((entry) => {
      initialMap[entry.group] = entry;
    });
    setModalSelectedVariants(initialMap);
    setModalNote('');
    setSelectedProduct(product);
  };

  const handleQuickAdd = (product: any) => {
    const groups = normalizeVariantGroups(product.variants);
    if (groups.length > 0) {
      openProductModal(product);
      return;
    }

    if (getProductCartQty(product.id) >= product.stock) {
      showToast(`Stok maksimal untuk ${product.name} (${product.stock} unit) sudah di keranjang.`, 'warning');
      return;
    }

    addToCart({
      id: product.id,
      name: product.name,
      price: getEffectivePrice(product),
      image: product.image_url,
      weight: product.weight || 0,
      stock: product.stock
    });
    showToast(`${product.name} ditambahkan ke keranjang.`, 'success');
  };

  const hoursSummary = useMemo(() => {
    if (!mountedClient) return null;
    return getTodayOperatingSummary(storeData?.operating_hours, isStoreActive);
  }, [mountedClient, storeData?.operating_hours, isStoreActive]);

  const modalVariantGroups = useMemo(
    () => (selectedProduct ? normalizeVariantGroups(selectedProduct.variants) : []),
    [selectedProduct]
  );

  const modalSelectedList = useMemo(
    () =>
      modalVariantGroups
        .map((group) => modalSelectedVariants[group.name])
        .filter((v): v is SelectedCartVariant => Boolean(v)),
    [modalVariantGroups, modalSelectedVariants]
  );

  const modalVariantExtra = useMemo(
    () => computeVariantExtra(modalSelectedList),
    [modalSelectedList]
  );

  const modalBasePrice = selectedProduct ? getEffectivePrice(selectedProduct) : 0;
  const modalUnitPrice = modalBasePrice + modalVariantExtra;

  return (
    <div className="flex flex-col gap-6 md:gap-8">

      {/* Store Info Banner */}
      <div className="relative bg-white border border-gray-100 rounded-[2.5rem] p-6 sm:p-10 mt-2 shadow-[0_20px_50px_rgba(0,0,0,0.04)] overflow-hidden transition-all hover:shadow-[0_30px_60px_rgba(0,0,0,0.08)] group">
        {/* Decorative Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-white to-white pointer-events-none" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-[80px] -mr-32 -mt-32 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/5 rounded-full blur-[60px] -ml-24 -mb-24" />
        
        {/* Subtle Pattern Overlay */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}></div>

        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-8">
          {/* Logo Section */}
          <div className="relative shrink-0">
            {storeData.logo_url ? (
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[2rem] bg-white p-1.5 shadow-2xl shadow-primary-500/20 overflow-hidden flex items-center justify-center ring-1 ring-gray-100 group-hover:scale-105 transition-transform duration-500">
                 <img 
                   src={storeData.logo_url} 
                   alt={storeName} 
                   className="w-full h-full object-cover rounded-[1.5rem]" 
                   onError={(e) => {
                     (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(storeName)}&background=random&size=128`;
                   }}
                 />
              </div>
            ) : (
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[2rem] bg-gradient-to-br from-primary-500 to-primary-600 shadow-2xl shadow-primary-500/20 flex items-center justify-center text-white text-4xl font-black group-hover:scale-105 transition-transform duration-500">
                 {storeName.charAt(0).toUpperCase()}
              </div>
            )}
            {storeData.is_verified && (
              <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white p-1 rounded-full shadow-lg ring-4 ring-white animate-in zoom-in duration-500">
                <Check size={14} strokeWidth={4} />
              </div>
            )}
          </div>
          
          {/* Info Section */}
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-gray-900 drop-shadow-sm">
                {storeName}
              </h1>
              
              <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                {!isStoreActive ? (
                  <span className="px-3 py-1 bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-widest rounded-full border border-red-200 flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                    Sedang Libur
                  </span>
                ) : hoursSummary && !hoursSummary.isOpenNow ? (
                  <span className="px-3 py-1 bg-amber-50 text-amber-800 text-[10px] font-black uppercase tracking-widest rounded-full border border-amber-200 flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                    Di Luar Jam Buka
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-green-50 text-green-700 text-[10px] font-black uppercase tracking-widest rounded-full border border-green-100 flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    Online
                  </span>
                )}
              </div>
            </div>
            
            <p className="text-sm md:text-base font-medium text-gray-500 leading-relaxed max-w-2xl">
              {storeData.store_description || 'Nikmati pengalaman belanja produk premium dengan pelayanan terbaik langsung melalui WhatsApp.'}
            </p>
            
            <div className="mt-6 flex flex-wrap justify-center sm:justify-start gap-3">
               {Boolean(storeData.is_verified) ? (
                 <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-700 bg-blue-50 px-3.5 py-2 rounded-xl border border-blue-200 shadow-xs cursor-default">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    Toko Terverifikasi
                 </div>
               ) : storeData.store_category ? (
                 <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 bg-gray-50 px-3.5 py-2 rounded-xl border border-gray-200/80 cursor-default">
                    <StoreIcon className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                    {storeData.store_category}
                 </div>
               ) : null}

               <Link
                 href={`/${storeData.slug}/hours`}
                 className="flex items-center gap-1.5 text-xs font-bold text-gray-600 bg-gray-50 px-3.5 py-2 rounded-xl border border-gray-200/80 transition-colors hover:bg-white hover:border-primary-300 hover:text-primary-700"
               >
                  <Clock className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                  <span>
                    {hoursSummary
                      ? `${hoursSummary.todayDay}: ${hoursSummary.todayHoursText}`
                      : 'Lihat Jam Operasional'}
                  </span>
               </Link>

               <div className="flex items-center gap-2 text-xs font-bold text-gray-500 bg-gray-50 px-3.5 py-2 rounded-xl border border-gray-200/80 transition-colors hover:bg-white hover:border-primary-200 cursor-default">
                  <svg className="w-4 h-4 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                  Bayar via WA
               </div>

               {mountedClient && (
                 <button
                   type="button"
                   onClick={() => {
                     const nextFav = toggleFavoriteStore({
                       slug: storeData.slug,
                       storeName: storeData.store_name || storeData.slug,
                       logoUrl: storeData.logo_url || null,
                       storeCategory: storeData.store_category || null,
                     });
                     setIsFavorite(nextFav);
                     showToast(
                       nextFav
                         ? `${storeName} disimpan ke Toko Favorit Anda.`
                         : `${storeName} dihapus dari daftar Favorit.`,
                       'info'
                     );
                   }}
                   className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
                     isFavorite
                       ? 'bg-rose-50 text-rose-600 border-rose-200 shadow-xs'
                       : 'bg-gray-50 text-gray-600 border-gray-200/80 hover:bg-white hover:border-rose-200 hover:text-rose-600'
                   }`}
                 >
                   <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
                   <span>{isFavorite ? 'Favorit' : 'Simpan Toko'}</span>
                 </button>
               )}
            </div>
          </div>
        </div>
      </div>

      {/* Store Holiday Notice */}
      {!isStoreActive && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-5 py-4 rounded-2xl text-sm font-bold flex items-center gap-3">
          <span>⚠️</span>
          <span>Toko ini sedang libur sementara. Anda tetap dapat melihat katalog produk, namun pemesanan melalui keranjang dinonaktifkan untuk sementara.</span>
        </div>
      )}

      {/* Active Dine-In Table Self-Order Banner */}
      {tableOrderingEnabled && activeOrderMode === 'dine-in' && activeTableNumber && (
        <div className="bg-primary-50 border border-primary-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-gray-900">
                Order Mandiri • Meja {activeTableNumber}
              </p>
              <p className="text-xs text-gray-600 font-medium mt-0.5">
                Pilih menu favorit Anda lalu klik keranjang. Pesanan langsung dikirim ke kasir beserta nomor meja.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStoreTableNumber(storeData.slug, '');
              setStoreOrderMode(storeData.slug, 'delivery');
            }}
            className="text-xs font-bold text-primary-700 hover:text-primary-800 bg-white border border-primary-200 px-3.5 py-2 rounded-xl transition-colors shrink-0 self-start sm:self-auto"
          >
            Ubah ke Pesan Antar
          </button>
        </div>
      )}

      {/* Announcement Bar */}
      {storeData.announcement_text && (
        <div className="relative overflow-hidden bg-primary-600 py-3 rounded-2xl shadow-lg shadow-primary-500/10">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'%3E%3Ccircle cx='3' cy='3' r='3'/%3E%3Ccircle cx='13' cy='13' r='3'/%3E%3C/g%3E%3C/svg%3E")` }}></div>
          <div className="flex whitespace-nowrap animate-marquee relative z-10">
            <span className="text-white text-xs font-black uppercase tracking-widest px-4 flex items-center gap-3">
              {storeData.announcement_text}
              <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
              {storeData.announcement_text}
              <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
              {storeData.announcement_text}
              <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
              {storeData.announcement_text}
            </span>
          </div>
          
          <style dangerouslySetInnerHTML={{ __html: `
            .animate-marquee {
              animation: marquee 30s linear infinite;
            }
            @keyframes marquee {
              0% { transform: translateX(0); }
              100% { transform: translateX(-50%); }
            }
          `}} />
        </div>
      )}
      
      {/* Sticky Category Bar */}
      <div id="category-bar" className="sticky top-16 md:top-20 z-40 bg-white/90 backdrop-blur-md border-b border-gray-100 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 shadow-sm transition-all space-y-3">
        <div className="flex overflow-x-auto hide-scrollbar gap-2 sm:gap-3 items-center">
          {dynamicCategories.map(category => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap px-6 py-2.5 rounded-2xl text-sm font-bold transition-all duration-300 ${
                activeCategory === category 
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20 scale-105' 
                  : 'bg-gray-50 text-gray-500 hover:bg-white hover:text-primary-600 hover:shadow-sm border border-transparent hover:border-gray-100'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="text-xs font-bold text-gray-400">
            Menampilkan <span className="text-gray-700">{filteredProducts.length}</span> produk
          </p>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Urutkan produk"
              className="text-xs font-bold text-gray-700 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 outline-none focus:border-primary-500"
            >
              <option value="default">Urutkan: Terbaru</option>
              <option value="best_seller">Terlaris (Paling Laku)</option>
              <option value="cheapest">Harga Termurah</option>
              <option value="expensive">Harga Termahal</option>
              <option value="discount">Diskon Terbesar</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6 pb-16">
        {filteredProducts.map((product) => {
          const productCartLines = cartItems.filter((item) => String(item.id) === String(product.id));
          const totalInCartQty = productCartLines.reduce((sum, item) => sum + item.quantity, 0);
          const productVariantGroups = normalizeVariantGroups(product.variants);
          const hasVariants = productVariantGroups.length > 0;
          const discountPercent = getDiscountPercent(product);
          const isFlashSale = isActiveFlashSale(product);
          const soldCount = Number(product.sold_count) || 0;
          const isBestSeller = topBestSellerIds.has(String(product.id));

          return (
          <div 
            key={product.id} 
            onClick={() => openProductModal(product)}
            className="relative bg-white border border-gray-100 rounded-3xl p-4 hover:shadow-xl hover:border-primary-100 transition-all duration-500 group flex flex-col h-full cursor-pointer"
          >
            
            {/* Flash Sale Badge */}
            {isFlashSale ? (
              <div className="absolute top-6 left-6 z-10 flex flex-col gap-1 items-start">
                <div className="bg-gradient-to-r from-orange-500 to-red-600 text-white px-2.5 py-1.5 rounded-xl shadow-lg flex flex-col items-center">
                  <div className="flex items-center gap-1 mb-0.5">
                    <Flame className="w-3 h-3 fill-white" />
                    <span className="text-[10px] font-black uppercase tracking-tighter">
                      {discountPercent > 0 ? `-${discountPercent}%` : 'Flash Sale'}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono font-black border-t border-white/20 pt-0.5">
                    <Countdown 
                      date={new Date(product.discount_until)} 
                      renderer={({ hours, minutes, seconds }) => (
                        <span>{hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}</span>
                      )}
                    />
                  </div>
                </div>
              </div>
            ) : isBestSeller ? (
              <div className="absolute top-6 left-6 z-10 inline-flex items-center gap-1 bg-amber-500 text-white px-2.5 py-1 rounded-xl shadow-md text-[10px] font-black tracking-wide">
                <Flame className="w-3 h-3 fill-white" />
                Terlaris
              </div>
            ) : null}

            {/* Product Image */}
            <div className="w-full aspect-[4/5] relative rounded-2xl overflow-hidden mb-4 bg-gray-50 border border-gray-50 flex items-center justify-center">
              {product.image_url ? (
                <img 
                  src={product.image_url} 
                  alt={product.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://placehold.co/400x500/f8fafc/cbd5e1?text=No+Image';
                  }}
                />
              ) : (
                <ImageIcon className="w-10 h-10 text-gray-200" />
              )}
            </div>
            
            {/* Product Details */}
            <div className="flex flex-col flex-grow text-left">
              <h3 className="text-sm font-bold text-gray-900 line-clamp-2 leading-snug group-hover:text-primary-600 transition-colors">
                {product.name}
              </h3>
              <p className="text-[11px] text-gray-400 mt-2 font-bold uppercase tracking-tight">
                {product.unit}
                {product.weight > 0 && ` • ${product.weight >= 1000 ? `${(product.weight / 1000).toFixed(1)}kg` : `${product.weight}g`}`}
                {soldCount > 0 && ` • Dipesan ${soldCount}x`}
              </p>

              {isFlashSale && isBestSeller && (
                <span className="mt-1 inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                  <Flame className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                  Menu Terlaris
                </span>
              )}

              {hasVariants && (
                <span className="mt-1.5 inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold">
                  <Layers className="w-2.5 h-2.5" />
                  {productVariantGroups.length} Pilihan Varian
                </span>
              )}
              
              <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  {isFlashSale ? (
                    <>
                      <span className="text-[10px] text-gray-400 line-through font-bold truncate">
                        {formatRupiah(product.price)}
                      </span>
                      <span className="text-orange-600 font-black text-sm md:text-lg tracking-tighter truncate">
                        {formatRupiah(product.discount_price)}
                      </span>
                    </>
                  ) : (
                    <span className="text-primary-600 font-extrabold text-sm md:text-lg truncate">
                      {formatRupiah(product.price)}
                    </span>
                  )}
                </div>
                
                {product.stock > 0 && isStoreActive ? (
                  totalInCartQty > 0 ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center bg-primary-50 border border-primary-200 rounded-2xl p-0.5 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (productCartLines.length === 1) {
                            decrementOrRemove(getCartItemKey(productCartLines[0]));
                          } else {
                            openCartDrawer();
                          }
                        }}
                        className="w-7 h-7 flex items-center justify-center rounded-xl text-primary-700 hover:bg-white transition-colors"
                        aria-label={`Kurangi ${product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-black text-primary-700">
                        {totalInCartQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className="w-7 h-7 flex items-center justify-center rounded-xl bg-primary-500 text-white hover:bg-primary-600 transition-colors"
                        aria-label={hasVariants ? `Pilih varian ${product.name}` : `Tambah ${product.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickAdd(product);
                      }}
                      aria-label={hasVariants ? `Pilih varian ${product.name}` : `Tambah ${product.name} ke keranjang`}
                      className="w-10 h-10 shrink-0 bg-primary-500 text-white rounded-2xl flex items-center justify-center hover:bg-primary-600 active:scale-90 transition-all shadow-lg shadow-primary-500/20 focus:outline-none ring-offset-2 focus:ring-2 focus:ring-primary-500"
                    >
                      <Plus className="w-6 h-6" />
                    </button>
                  )
                ) : product.stock <= 0 ? (
                  <span className="text-[9px] font-black uppercase text-red-400 bg-red-50 px-2 py-1 rounded-lg border border-red-100 shrink-0">
                    Out
                  </span>
                ) : (
                  <span className="text-[9px] font-black uppercase text-amber-600 bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 shrink-0">
                    Libur
                  </span>
                )}
              </div>
            </div>
            
            {product.stock <= 0 && (
              <div className="absolute inset-0 bg-white/40 backdrop-grayscale-[0.5] z-[5] pointer-events-none rounded-3xl" />
            )}
          </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="py-24 text-center space-y-4">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-2">
             <StoreIcon className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-gray-900 font-bold">Produk tidak ditemukan</h3>
          <p className="text-gray-500 text-sm">Coba cari dengan kata kunci lain atau pilih kategori berbeda.</p>
          {(searchQuery || activeCategory !== 'Semua' || sortBy !== 'default') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('Semua');
                setSortBy('default');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-50 text-primary-700 rounded-xl font-bold text-xs hover:bg-primary-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      )}
      
      <TestimonialSlider storeId={storeData.id} />

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <div 
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setSelectedProduct(null)}
          />
          <div className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Header / Close Button */}
            <button 
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-white/80 backdrop-blur text-gray-500 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="overflow-y-auto hide-scrollbar flex-1 flex flex-col">
              {/* Image Section */}
              <div className="w-full aspect-square relative bg-gray-50 shrink-0 flex items-center justify-center">
                {selectedProduct.discount_price && selectedProduct.discount_until && new Date(selectedProduct.discount_until) > new Date() && (
                  <div className="absolute top-4 left-4 z-10 bg-gradient-to-r from-orange-500 to-red-600 text-white px-3 py-1.5 rounded-xl shadow-lg flex flex-col items-center">
                    <div className="flex items-center gap-1 mb-0.5">
                      <Flame className="w-3 h-3 fill-white" />
                      <span className="text-[10px] font-black uppercase tracking-tighter">Flash Sale</span>
                    </div>
                    <div className="text-[11px] font-mono font-black border-t border-white/20 pt-0.5">
                      <Countdown 
                        date={new Date(selectedProduct.discount_until)} 
                        renderer={({ hours, minutes, seconds }) => (
                          <span>{hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}</span>
                        )}
                      />
                    </div>
                  </div>
                )}
                {selectedProduct.image_url ? (
                  <img 
                    src={selectedProduct.image_url} 
                    alt={selectedProduct.name} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://placehold.co/600x600/f8fafc/cbd5e1?text=Gambar+Tidak+Tersedia';
                    }}
                  />
                ) : (
                  <ImageIcon className="w-16 h-16 text-gray-200" />
                )}
              </div>

              {/* Details Section */}
              <div className="p-6 md:p-8 flex-1 flex flex-col bg-white">
                <div className="mb-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-primary-600 mb-2">
                    {selectedProduct.category}
                  </p>
                  <h2 className="text-2xl font-extrabold text-gray-900 leading-tight">
                    {selectedProduct.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${selectedProduct.stock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      Sisa {selectedProduct.stock} Unit
                    </span>
                    {(selectedProduct.weight || 0) > 0 && (
                      <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-lg">
                        {selectedProduct.weight >= 1000 ? `${(selectedProduct.weight / 1000).toFixed(1)}kg` : `${selectedProduct.weight}g`}
                      </span>
                    )}
                    {(Number(selectedProduct.sold_count) || 0) > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                          topBestSellerIds.has(String(selectedProduct.id))
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {topBestSellerIds.has(String(selectedProduct.id)) && (
                          <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        )}
                        {topBestSellerIds.has(String(selectedProduct.id))
                          ? `Terlaris • Dipesan ${selectedProduct.sold_count}x`
                          : `Dipesan ${selectedProduct.sold_count}x`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Pricing */}
                <div className="mb-5 bg-gray-50 p-4 rounded-2xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-gray-500">Harga Satuan</span>
                    {modalVariantExtra > 0 && (
                      <p className="text-[11px] font-bold text-emerald-600 mt-0.5">
                        Termasuk +{formatRupiah(modalVariantExtra)} opsi varian
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end">
                    {selectedProduct.discount_price && selectedProduct.discount_until && new Date(selectedProduct.discount_until) > new Date() ? (
                      <>
                        <span className="text-xs text-gray-400 line-through font-bold">
                          {formatRupiah(selectedProduct.price + modalVariantExtra)}
                        </span>
                        <span className="text-orange-600 font-black text-2xl tracking-tighter">
                          {formatRupiah(modalUnitPrice)}
                        </span>
                      </>
                    ) : (
                      <span className="text-primary-600 font-black text-2xl tracking-tight">
                        {formatRupiah(modalUnitPrice)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Variant Selectors */}
                {modalVariantGroups.length > 0 && (
                  <div className="mb-5 space-y-4">
                    {modalVariantGroups.map((group) => {
                      const activeOption = modalSelectedVariants[group.name]?.option;
                      return (
                        <div key={group.name} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">
                              {group.name}
                            </span>
                            <span className="text-[10px] font-bold text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full">
                              Pilih 1
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {group.options.map((opt) => {
                              const isSelected = activeOption === opt.label;
                              return (
                                <button
                                  key={opt.label}
                                  type="button"
                                  onClick={() =>
                                    setModalSelectedVariants((prev) => ({
                                      ...prev,
                                      [group.name]: {
                                        group: group.name,
                                        option: opt.label,
                                        price_delta: opt.price_delta,
                                      },
                                    }))
                                  }
                                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                                    isSelected
                                      ? 'bg-primary-50 border-primary-500 text-primary-700 ring-1 ring-primary-500 shadow-xs'
                                      : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  {opt.price_delta > 0 && (
                                    <span className={`text-[10px] font-black ${isSelected ? 'text-primary-600' : 'text-gray-400'}`}>
                                      +{formatRupiah(opt.price_delta)}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Per-item Buyer Note */}
                {selectedProduct.allow_item_note !== false && (
                  <div className="mb-5">
                    <label className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <MessageSquare className="w-3.5 h-3.5 text-primary-600" />
                      Catatan Menu (Opsional)
                    </label>
                    <input
                      type="text"
                      value={modalNote}
                      maxLength={200}
                      onChange={(e) => setModalNote(e.target.value)}
                      placeholder="Cth: Less sugar, tanpa biji, es dipisah..."
                      className="w-full px-3.5 py-2.5 text-xs font-medium bg-gray-50 border border-gray-200 rounded-xl focus:border-primary-500 focus:bg-white outline-none text-gray-800"
                    />
                  </div>
                )}

                {/* Description */}
                {selectedProduct.description ? (
                  <div className="mb-8 flex-1">
                    <h3 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                      <span className="w-1 h-4 bg-primary-500 rounded-full"></span>
                      Deskripsi Produk
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                      {selectedProduct.description}
                    </p>
                  </div>
                ) : (
                  <div className="mb-8 flex-1" />
                )}
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="p-4 sm:p-6 border-t border-gray-100 bg-white shrink-0 flex flex-col gap-3">
              {selectedProduct.stock > 0 && isStoreActive && (
                <div className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl px-4 py-2">
                  <span className="text-xs font-bold text-gray-600">Jumlah Pembelian</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-gray-600 hover:text-primary-600"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-black text-gray-900">{modalQty}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = Math.max(1, selectedProduct.stock - getProductCartQty(selectedProduct.id));
                        setModalQty((q) => Math.min(remaining, q + 1));
                      }}
                      className="w-8 h-8 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-gray-600 hover:text-primary-600"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <button
                disabled={selectedProduct.stock <= 0 || !isStoreActive}
                onClick={() => {
                  const availableToAdd = selectedProduct.stock - getProductCartQty(selectedProduct.id);
                  if (availableToAdd <= 0) {
                    showToast(`Stok maksimal ${selectedProduct.name} sudah di keranjang.`, 'warning');
                    return;
                  }
                  const addCount = Math.min(modalQty, availableToAdd);
                  const cleanNote = modalNote.trim();
                  const cartKey = buildCartItemKey(selectedProduct.id, modalSelectedList, cleanNote);
                  addToCart({
                    id: selectedProduct.id,
                    cartKey,
                    name: selectedProduct.name,
                    price: modalUnitPrice,
                    image: selectedProduct.image_url,
                    weight: selectedProduct.weight || 0,
                    stock: selectedProduct.stock,
                    selectedVariants: modalSelectedList,
                    note: cleanNote || undefined,
                    quantity: addCount,
                  });
                  showToast(`${addCount}x ${selectedProduct.name} ditambahkan ke keranjang.`, 'success');
                  setSelectedProduct(null);
                }}
                className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-base transition-all ${
                  selectedProduct.stock > 0 && isStoreActive
                    ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-xl shadow-primary-500/20 active:scale-[0.98]' 
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {!isStoreActive ? (
                  'Toko Sedang Libur'
                ) : selectedProduct.stock > 0 ? (
                  <>
                    <Plus className="w-5 h-5" />
                    Tambah ke Keranjang • {formatRupiah(modalUnitPrice * modalQty)}
                  </>
                ) : (
                  'Stok Habis'
                )}
              </button>

              <a 
                href={`https://wa.me/?text=${encodeURIComponent(`Halo! Cek produk menarik ini: ${selectedProduct.name} - ${formatRupiah(selectedProduct.discount_price && selectedProduct.discount_until && new Date(selectedProduct.discount_until) > new Date() ? selectedProduct.discount_price : selectedProduct.price)}\n\nLihat selengkapnya di: ${typeof window !== 'undefined' ? window.location.href : ''}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-all active:scale-[0.98]"
              >
                <svg className="w-4 h-4 fill-gray-600" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                Bagikan Produk
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Back to Dashboard Button for Sellers */}
      {user && (
        <Link 
          href="/dashboard"
          className="fixed bottom-24 sm:bottom-6 left-6 z-[90] bg-gray-900 text-white shadow-xl flex items-center gap-2 px-3 py-2 rounded-full hover:bg-gray-800 transition-all hover:scale-105 active:scale-95 border border-gray-700"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span className="font-bold text-xs hidden sm:inline">Dashboard</span>
        </Link>
      )}
    </div>
  );
}
