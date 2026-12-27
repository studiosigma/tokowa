"use client";

import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Search,
  Store,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Compass,
  Package,
  UtensilsCrossed,
  X,
  Navigation,
  Heart,
  ShoppingBag,
  Clock,
  Trash2,
  LayoutDashboard,
} from 'lucide-react';
import { createClient } from '../lib/supabase/client';
import { isMockMode, STORE_CATEGORIES } from '../lib/env';
import { useFeedbackStore } from '../store/useFeedbackStore';
import { useAuthStore } from '../store/useAuthStore';
import {
  getVisitedStores,
  toggleFavoriteStore,
  getLocalOrders,
  clearLocalOrders,
  VisitedStoreRecord,
  LocalOrderRecord,
} from '../lib/customerActivity';

export interface ExploreStoreItem {
  id: string;
  store_name: string;
  slug: string;
  store_description: string | null;
  logo_url: string | null;
  is_verified: boolean;
  store_category: string;
  area_label: string;
  table_ordering_enabled: boolean;
  origin_city_id: number | null;
  city_name: string | null;
  province_name: string | null;
  product_count: number;
  distance_km: number | null;
}

export interface ExploreCityOption {
  id: number;
  name: string;
  type: string;
}

type RadiusOption = 3 | 5 | 10 | 'all';

const RADIUS_OPTIONS: Array<{ value: RadiusOption; label: string }> = [
  { value: 3, label: '3 km (Kuliner Cepat)' },
  { value: 5, label: '5 km (Ideal)' },
  { value: 10, label: '10 km' },
  { value: 'all', label: 'Semua Jarak' },
];

function formatDistanceLabel(km: number | null): string {
  if (km === null || km === undefined || !Number.isFinite(km)) return '';
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `~${meters} m`;
  }
  return `~${km.toFixed(1)} km`;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function StoreExploreCard({ store }: { store: ExploreStoreItem }) {
  const distanceLabel = formatDistanceLabel(store.distance_km);
  const locationParts = [store.area_label, store.city_name].filter(Boolean);

  return (
    <Link
      href={`/${store.slug}`}
      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md hover:border-primary-200 transition-all flex flex-col justify-between gap-4 group"
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center font-extrabold text-lg text-primary-700 shrink-0 overflow-hidden">
            {store.logo_url ? (
              <img
                src={store.logo_url}
                alt={store.store_name}
                className="w-full h-full object-cover"
              />
            ) : (
              store.store_name.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="font-extrabold text-gray-900 text-base truncate group-hover:text-primary-700 transition-colors">
                {store.store_name}
              </h3>
              {store.is_verified && (
                <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
              )}
            </div>
            <p className="text-xs text-gray-500 font-medium truncate mt-0.5">
              {locationParts.length > 0 ? locationParts.join(' • ') : 'TokoWA Indonesia'}
            </p>
          </div>

          {distanceLabel && (
            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Navigation className="w-3 h-3" />
              {distanceLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-gray-100 text-gray-700">
            {store.store_category || 'Umum'}
          </span>
          {store.table_ordering_enabled && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-primary-50 text-primary-700 border border-primary-100">
              <UtensilsCrossed className="w-3 h-3" />
              Order Meja
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm text-gray-600 font-medium line-clamp-2 leading-relaxed">
          {store.store_description ||
            `Lihat katalog produk terbaru dari ${store.store_name} dan pesan langsung lewat WhatsApp.`}
        </p>
      </div>

      <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-gray-500">
          <Package className="w-3.5 h-3.5 text-gray-400" />
          {store.product_count} produk
        </span>
        <span className="inline-flex items-center gap-1 font-extrabold text-primary-600 group-hover:translate-x-0.5 transition-transform">
          Kunjungi Toko <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}

export default function ExploreClient({
  initialStores,
  cities,
}: {
  initialStores: ExploreStoreItem[];
  cities: ExploreCityOption[];
}) {
  const supabase = createClient();
  const showToast = useFeedbackStore((state) => state.showToast);
  const { user } = useAuthStore();

  const [mounted, setMounted] = useState(false);
  const [activeBuyerTab, setActiveBuyerTab] = useState<'explore' | 'saved' | 'orders'>('explore');
  const [visitedStores, setVisitedStores] = useState<VisitedStoreRecord[]>([]);
  const [localOrders, setLocalOrders] = useState<LocalOrderRecord[]>([]);

  const [stores, setStores] = useState<ExploreStoreItem[]>(initialStores);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedCityId, setSelectedCityId] = useState<number | ''>('');
  const [radiusKm, setRadiusKm] = useState<RadiusOption>(5);

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    setMounted(true);
    setVisitedStores(getVisitedStores());
    setLocalOrders(getLocalOrders());
  }, []);

  const isSellerLoggedIn = mounted && Boolean(user?.id);
  const sellerHref = !isSellerLoggedIn
    ? '/login'
    : user?.isAdmin
      ? '/admin'
      : user?.is_setup_complete
        ? '/dashboard'
        : '/setup';

  const favoriteStores = useMemo(
    () => visitedStores.filter((s) => s.isFavorite),
    [visitedStores]
  );
  const recentOnlyStores = useMemo(
    () => visitedStores.filter((s) => !s.isFavorite),
    [visitedStores]
  );

  const fetchNearbyWithCoords = useCallback(
    async (lat: number | null, lng: number | null) => {
      if (isMockMode()) return;

      const { data, error } = await supabase.rpc('explore_stores', {
        p_lat: lat,
        p_lng: lng,
        p_city_id: null,
        p_category: null,
        p_search: null,
      });

      if (error) {
        showToast(`Gagal memuat toko terdekat: ${error.message}`, 'error');
        return;
      }

      if (Array.isArray(data)) {
        setStores(data as ExploreStoreItem[]);
      }
    },
    [supabase, showToast]
  );

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser Anda tidak mendukung deteksi lokasi GPS.', 'warning');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserCoords(coords);
        setSelectedCityId('');
        await fetchNearbyWithCoords(coords.lat, coords.lng);
        setLocating(false);
        showToast('Lokasi terdeteksi! Toko diurutkan dari jarak terdekat.', 'success');
      },
      () => {
        setLocating(false);
        showToast(
          'Izin lokasi ditolak atau GPS tidak aktif. Gunakan filter Kota untuk mencari toko.',
          'warning'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleClearLocation = async () => {
    setUserCoords(null);
    await fetchNearbyWithCoords(null, null);
  };

  const { primaryMatches, fallbackMatches } = useMemo(() => {
    const q = search.trim().toLowerCase();

    const matchesSearchAndFilter = (s: ExploreStoreItem) => {
      if (selectedCategory !== 'Semua' && s.store_category !== selectedCategory) {
        return false;
      }
      if (selectedCityId !== '' && s.origin_city_id !== Number(selectedCityId)) {
        return false;
      }
      if (!q) return true;
      return (
        s.store_name.toLowerCase().includes(q) ||
        (s.store_description || '').toLowerCase().includes(q) ||
        (s.area_label || '').toLowerCase().includes(q) ||
        (s.city_name || '').toLowerCase().includes(q)
      );
    };

    const baseFiltered = stores.filter(matchesSearchAndFilter);

    if (!userCoords || radiusKm === 'all') {
      return { primaryMatches: baseFiltered, fallbackMatches: [] as ExploreStoreItem[] };
    }

    const withinRadius = baseFiltered.filter(
      (s) => s.distance_km !== null && s.distance_km <= radiusKm
    );

    if (withinRadius.length >= 4) {
      return { primaryMatches: withinRadius, fallbackMatches: [] as ExploreStoreItem[] };
    }

    // Smart Fallback: include nearby stores outside selected radius or city-level discoverable stores
    const withinIds = new Set(withinRadius.map((s) => s.id));
    const expanded = baseFiltered.filter((s) => !withinIds.has(s.id)).slice(0, 12);

    return { primaryMatches: withinRadius, fallbackMatches: expanded };
  }, [stores, search, selectedCategory, selectedCityId, userCoords, radiusKm]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col">
      {/* Header matching TokoWA Brand */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-primary-100 bg-primary-50 shrink-0">
              <img src="/icons/icon-192.png" alt="Logo TokoWA" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-gray-900 block leading-none">
                TokoWA
              </span>
              <span className="text-[10px] font-bold text-primary-600 uppercase tracking-widest">
                Explore UMKM
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              className="hidden sm:inline-flex px-3.5 py-2 text-xs sm:text-sm font-bold text-gray-600 hover:text-primary-700 transition-colors"
            >
              Beranda
            </Link>
            <Link
              href={sellerHref}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition-colors"
            >
              {isSellerLoggedIn ? <LayoutDashboard className="w-4 h-4" /> : <Store className="w-4 h-4" />}
              <span>{isSellerLoggedIn ? 'Dashboard Penjual' : 'Masuk / Buka Toko'}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6 sm:space-y-8">
        {/* Buyer Mode Switcher */}
        <div className="bg-white p-1.5 rounded-2xl border border-gray-200/80 shadow-xs inline-flex flex-wrap gap-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveBuyerTab('explore')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeBuyerTab === 'explore'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Jelajahi Toko</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveBuyerTab('saved')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeBuyerTab === 'saved'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Favorit &amp; Riwayat</span>
            {mounted && visitedStores.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  activeBuyerTab === 'saved'
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {visitedStores.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveBuyerTab('orders')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeBuyerTab === 'orders'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Pesanan Saya</span>
            {mounted && localOrders.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  activeBuyerTab === 'orders'
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {localOrders.length}
              </span>
            )}
          </button>
        </div>

        {activeBuyerTab === 'explore' && (
          <>
        {/* Hero & Filter Controls */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 font-extrabold text-[11px] border border-primary-100 mb-2">
                <Compass className="w-3.5 h-3.5" /> Direktori UMKM Terdekat
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Cari Toko &amp; Kuliner di Sekitarmu
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
                Temukan produk lokal atau kedai kuliner dengan fitur order mandiri—pesan langsung ke WhatsApp penjual tanpa komisi.
              </p>
            </div>

            {!userCoords ? (
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm shadow-primary-600/20 transition-all shrink-0 disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4" />
                )}
                {locating ? 'Mendeteksi Lokasi...' : 'Gunakan Lokasi Saya (GPS)'}
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-extrabold shrink-0">
                <Navigation className="w-4 h-4 text-emerald-600" />
                <span>GPS Aktif • Urut Terdekat</span>
                <button
                  type="button"
                  onClick={handleClearLocation}
                  className="p-1 hover:bg-emerald-100 rounded-full text-emerald-700"
                  aria-label="Hapus lokasi GPS"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Search + City Select */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama toko, kuliner, area kecamatan, atau kota..."
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 outline-none focus:bg-white focus:border-primary-500 transition-colors"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={selectedCityId}
                onChange={(e) =>
                  setSelectedCityId(e.target.value === '' ? '' : Number(e.target.value))
                }
                aria-label="Filter berdasarkan kota"
                className="w-full py-3 px-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-800 outline-none focus:bg-white focus:border-primary-500"
              >
                <option value="">Semua Kota / Kabupaten</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.type ? `${c.type} ${c.name}` : c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Radius Selector (shown clearly when GPS active) */}
          {userCoords && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-gray-500 mr-1">Radius Jarak:</span>
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setRadiusKm(opt.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    radiusKm === opt.value
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['Semua', ...STORE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${
                  selectedCategory === cat
                    ? 'bg-primary-50 border-primary-200 text-primary-700'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Primary Results */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              {userCoords && radiusKm !== 'all'
                ? `Toko dalam Radius ${radiusKm} km (${primaryMatches.length})`
                : `Daftar Toko Tersedia (${primaryMatches.length})`}
            </h2>
          </div>

          {primaryMatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {primaryMatches.map((store) => (
                <StoreExploreCard key={store.id} store={store} />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center space-y-3 shadow-sm">
              <Store className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="text-base font-extrabold text-gray-900">
                {userCoords && radiusKm !== 'all'
                  ? `Belum ada toko dalam radius ${radiusKm} km`
                  : 'Belum ada toko yang cocok dengan pencarian Anda'}
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 font-medium max-w-md mx-auto">
                {fallbackMatches.length > 0
                  ? 'Lihat toko di area yang lebih luas atau kota sekitar di bawah ini.'
                  : 'Jika Anda pemilik toko di TokoWA, aktifkan opsi Tampil di Explore pada menu Pengaturan -> Lokasi & Explore.'}
              </p>
              {userCoords && radiusKm !== 'all' && (
                <button
                  type="button"
                  onClick={() => setRadiusKm('all')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-50 text-primary-700 font-bold text-xs rounded-xl hover:bg-primary-100 transition-colors"
                >
                  Tampilkan Semua Jarak
                </button>
              )}
            </div>
          )}
        </section>

        {/* Smart Fallback Expanded Results */}
        {fallbackMatches.length > 0 && (
          <section className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-6">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                  Rekomendasi di Area Lebih Luas &amp; Kota Lain
                </h2>
                <p className="text-xs text-gray-500 font-medium">
                  Menampilkan toko terdekat di luar radius {radiusKm} km yang siap melayani pemesanan online.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {fallbackMatches.map((store) => (
                <StoreExploreCard key={`fallback-${store.id}`} store={store} />
              ))}
            </div>
          </section>
        )}
          </>
        )}

        {activeBuyerTab === 'saved' && (
          <section className="space-y-6">
            {visitedStores.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-3xl p-10 text-center space-y-3 shadow-sm">
                <Heart className="w-10 h-10 text-rose-300 mx-auto" />
                <h2 className="text-lg font-extrabold text-gray-900">
                  Belum Ada Toko Favorit atau Terakhir Dilihat
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 font-medium max-w-md mx-auto">
                  Setiap toko yang Anda buka lewat QR meja, link media sosial, atau Explore akan tersimpan otomatis di perangkat ini agar mudah dibuka kembali.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveBuyerTab('explore')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-700 transition-colors"
                >
                  <Compass className="w-4 h-4" />
                  Jelajahi Toko Terdekat
                </button>
              </div>
            ) : (
              <>
                {favoriteStores.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                      Toko Favorit Anda ({favoriteStores.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {favoriteStores.map((item) => (
                        <div
                          key={`fav-${item.slug}`}
                          className="bg-white rounded-2xl border border-rose-100 p-4 shadow-sm flex items-center justify-between gap-3"
                        >
                          <Link href={`/${item.slug}`} className="flex items-center gap-3 min-w-0 flex-1 group">
                            <div className="w-12 h-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center font-extrabold text-primary-700 shrink-0 overflow-hidden">
                              {item.logoUrl ? (
                                <img src={item.logoUrl} alt={item.storeName} className="w-full h-full object-cover" />
                              ) : (
                                item.storeName.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-sm text-gray-900 truncate group-hover:text-primary-600">
                                {item.storeName}
                              </p>
                              <p className="text-[11px] font-bold text-gray-400 truncate">
                                {item.storeCategory || 'TokoWA'}
                              </p>
                            </div>
                          </Link>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                toggleFavoriteStore({ slug: item.slug, storeName: item.storeName });
                                setVisitedStores(getVisitedStores());
                              }}
                              title="Hapus dari Favorit"
                              className="p-2 rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-100 transition-colors"
                            >
                              <Heart className="w-4 h-4 fill-rose-500" />
                            </button>
                            <Link
                              href={`/${item.slug}`}
                              className="px-3 py-2 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-xl text-xs font-extrabold"
                            >
                              Buka
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {recentOnlyStores.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary-600" />
                      Terakhir Dikunjungi ({recentOnlyStores.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {recentOnlyStores.map((item) => (
                        <div
                          key={`recent-${item.slug}`}
                          className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between gap-3"
                        >
                          <Link href={`/${item.slug}`} className="flex items-center gap-3 min-w-0 flex-1 group">
                            <div className="w-12 h-12 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center font-extrabold text-gray-700 shrink-0 overflow-hidden">
                              {item.logoUrl ? (
                                <img src={item.logoUrl} alt={item.storeName} className="w-full h-full object-cover" />
                              ) : (
                                item.storeName.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-sm text-gray-900 truncate group-hover:text-primary-600">
                                {item.storeName}
                              </p>
                              <p className="text-[11px] font-medium text-gray-400 truncate">
                                {item.storeCategory || 'TokoWA'} • {new Date(item.visitedAt).toLocaleDateString('id-ID')}
                              </p>
                            </div>
                          </Link>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                toggleFavoriteStore({ slug: item.slug, storeName: item.storeName });
                                setVisitedStores(getVisitedStores());
                              }}
                              title="Simpan ke Favorit"
                              className="p-2 rounded-xl bg-gray-50 text-gray-400 hover:bg-rose-50 hover:text-rose-500 transition-colors"
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                            <Link
                              href={`/${item.slug}`}
                              className="px-3 py-2 bg-gray-100 text-gray-700 hover:bg-primary-50 hover:text-primary-700 rounded-xl text-xs font-extrabold"
                            >
                              Buka
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activeBuyerTab === 'orders' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                  Riwayat Pesanan Saya ({localOrders.length})
                </h2>
                <p className="text-xs text-gray-500 font-medium">
                  Tersimpan otomatis di perangkat ini setiap kali Anda mengirim pesanan ke WhatsApp.
                </p>
              </div>
              {localOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearLocalOrders();
                    setLocalOrders([]);
                    showToast('Riwayat pesanan lokal dibersihkan.', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Bersihkan
                </button>
              )}
            </div>

            {localOrders.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-3xl p-10 text-center space-y-3 shadow-sm">
                <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto" />
                <h3 className="text-lg font-extrabold text-gray-900">
                  Belum Ada Riwayat Pesanan di Perangkat Ini
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 font-medium max-w-md mx-auto">
                  Setelah Anda memilih menu dan menekan tombol checkout WhatsApp, ringkasan transaksi akan muncul di sini agar mudah dipesan ulang.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveBuyerTab('explore')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-700 transition-colors"
                >
                  <Compass className="w-4 h-4" />
                  Mulai Belanja Sekarang
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {localOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/${order.storeSlug}`}
                            className="font-extrabold text-base text-gray-900 hover:text-primary-600 truncate block"
                          >
                            {order.storeName}
                          </Link>
                          <p className="text-[11px] font-medium text-gray-400 mt-0.5">
                            {new Date(order.createdAt).toLocaleString('id-ID', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                            order.orderMode === 'dine-in'
                              ? 'bg-primary-50 text-primary-700 border border-primary-200'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {order.orderMode === 'dine-in'
                            ? `Meja ${order.tableNumber || '-'}`
                            : 'Kirim / Ambil'}
                        </span>
                      </div>

                      <div className="space-y-1.5 bg-gray-50 rounded-xl p-3 border border-gray-100">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="text-xs text-gray-700">
                            <div className="flex justify-between gap-2 font-bold">
                              <span>
                                {item.quantity}x {item.name}
                                {item.variantText ? ` (${item.variantText})` : ''}
                              </span>
                              <span className="shrink-0">{formatRupiah(item.price * item.quantity)}</span>
                            </div>
                            {item.note && (
                              <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                                Catatan: {item.note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total</p>
                        <p className="text-sm font-black text-primary-600">{formatRupiah(order.totalPrice)}</p>
                      </div>
                      <Link
                        href={`/${order.storeSlug}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-extrabold transition-colors"
                      >
                        Pesan Lagi <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Seller CTA Footer Banner */}
        <section className="bg-gray-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold">
              Punya Toko atau Usaha Kuliner Lokal?
            </h2>
            <p className="text-xs sm:text-sm text-gray-300 font-medium mt-1">
              Aktifkan lokasi toko Anda di Pengaturan agar pelanggan sekitar bisa menemukan toko Anda dari halaman Explore.
            </p>
          </div>
          <Link
            href="/dashboard/settings"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#25D366] hover:bg-[#16A34A] text-white rounded-xl font-extrabold text-xs sm:text-sm transition-colors"
          >
            Atur Lokasi Toko Saya <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
