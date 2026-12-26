"use client";

import {
  Package,
  MessageCircle,
  Activity,
  Copy,
  CheckCircle,
  TrendingUp,
  Plus,
  ExternalLink,
  CheckCircle2,
  Circle,
  ArrowRight,
  Sparkles,
  X,
  AlertTriangle,
  Clock,
  Wallet,
  ShoppingBag,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useProductStore } from '../../store/useProductStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { createClient } from '../../lib/supabase/client';
import { getSiteUrl, isMockMode } from '../../lib/env';

const formatRupiah = (number: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

const toLocalDateStr = (dateInput: string | Date) => {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function DashboardOverview() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const { settings } = useSettingsStore();
  const storeProducts = useProductStore((state) => state.products);
  const showToast = useFeedbackStore((state) => state.showToast);

  const [copied, setCopied] = useState(false);
  const [hasSharedLink, setHasSharedLink] = useState(false);
  const [hideChecklist, setHideChecklist] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [catalogStats, setCatalogStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    outOfStockCount: 0,
  });
  const [analytics, setAnalytics] = useState({
    totalPotentialRevenue: 0,
    totalItemsSold: 0,
    totalCheckoutCount: 0,
    weeklyCheckoutCount: 0,
    todayCheckoutCount: 0,
    todayRevenue: 0,
    dailyStats: [] as { day: string; count: number; h: string }[],
    topProducts: [] as { name: string; quantity: number; image: string; price: number }[],
    recentOrders: [] as { id: string; total_price: number; items_count: number; created_at: string }[],
  });

  useEffect(() => {
    setMounted(true);
    setHasSharedLink(localStorage.getItem('tokowa-shared-link') === '1');
    setHideChecklist(localStorage.getItem('tokowa-hide-onboarding') === '1');

    const fetchRealAnalytics = async () => {
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const buildEmptyWeek = () =>
        [...Array(7)].map((_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          return {
            dateStr: toLocalDateStr(d),
            dayName: days[d.getDay()],
            count: 0,
          };
        });

      if (!user?.store_id || isMockMode()) {
        const emptyWeek = buildEmptyWeek();
        const mockStoreId = user?.store_id || 'mock-store';
        const scopedProducts = storeProducts.filter((p) => p.store_id === mockStoreId);
        setCatalogStats({
          totalProducts: scopedProducts.length,
          activeProducts: scopedProducts.filter((p) => p.is_active !== false).length,
          outOfStockCount: scopedProducts.filter((p) => (Number(p.stock) || 0) <= 0).length,
        });
        setAnalytics({
          totalPotentialRevenue: 0,
          totalItemsSold: 0,
          totalCheckoutCount: isMockMode() ? settings.checkoutClicks : 0,
          weeklyCheckoutCount: 0,
          todayCheckoutCount: 0,
          todayRevenue: 0,
          dailyStats: emptyWeek.map((d) => ({ day: d.dayName, count: 0, h: '0%' })),
          topProducts: [],
          recentOrders: [],
        });
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const [{ data: logs, error }, { data: productsData, error: prodError }] = await Promise.all([
          supabase
            .from('checkout_logs')
            .select('id, total_price, items_count, created_at')
            .eq('store_id', user.store_id)
            .order('created_at', { ascending: false }),
          supabase
            .from('products')
            .select('id, stock, is_active')
            .eq('store_id', user.store_id),
        ]);

        if (error) throw error;
        if (!prodError && productsData) {
          setCatalogStats({
            totalProducts: productsData.length,
            activeProducts: productsData.filter((p: any) => p.is_active !== false).length,
            outOfStockCount: productsData.filter((p: any) => (Number(p.stock) || 0) <= 0).length,
          });
        }

        const safeLogs = logs || [];
        const todayStr = toLocalDateStr(new Date());
        const totalRevenue = safeLogs.reduce((acc, log) => acc + (Number(log.total_price) || 0), 0);
        const totalItems = safeLogs.reduce((acc, log) => acc + (Number(log.items_count) || 0), 0);

        const last7Days = buildEmptyWeek();
        let weeklyCount = 0;
        let todayCount = 0;
        let todayRev = 0;

        safeLogs.forEach((log) => {
          const logDate = toLocalDateStr(log.created_at);
          if (logDate === todayStr) {
            todayCount++;
            todayRev += Number(log.total_price) || 0;
          }
          const dayIndex = last7Days.findIndex((d) => d.dateStr === logDate);
          if (dayIndex !== -1) {
            last7Days[dayIndex].count++;
            weeklyCount++;
          }
        });

        const maxCount = Math.max(...last7Days.map((d) => d.count), 5);
        const dynamicDaily = last7Days.map((d) => ({
          day: d.dayName,
          count: d.count,
          h: `${(d.count / maxCount) * 100}%`,
        }));

        let topProducts: { name: string; quantity: number; image: string; price: number }[] = [];
        const logIds = safeLogs.map((l) => l.id).filter(Boolean);

        if (logIds.length > 0) {
          const { data: itemLogs, error: itemsError } = await supabase
            .from('order_items')
            .select(`
              product_id,
              quantity,
              price_at_checkout,
              products (name, image_url, price)
            `)
            .in('log_id', logIds);

          if (!itemsError && itemLogs) {
            const productMap = new Map<string, { name: string; quantity: number; image: string; price: number }>();
            itemLogs.forEach((item: any) => {
              const p = Array.isArray(item.products) ? item.products[0] : item.products;
              if (!p) return;
              const key = item.product_id || p.name;
              const existing = productMap.get(key) || {
                name: p.name,
                quantity: 0,
                image: p.image_url || '',
                price: p.price ?? item.price_at_checkout ?? 0,
              };
              existing.quantity += Number(item.quantity) || 0;
              productMap.set(key, existing);
            });
            topProducts = Array.from(productMap.values())
              .sort((a, b) => b.quantity - a.quantity)
              .slice(0, 3);
          }
        }

        setAnalytics({
          totalPotentialRevenue: totalRevenue,
          totalItemsSold: totalItems,
          totalCheckoutCount: safeLogs.length,
          weeklyCheckoutCount: weeklyCount,
          todayCheckoutCount: todayCount,
          todayRevenue: todayRev,
          dailyStats: dynamicDaily,
          topProducts,
          recentOrders: safeLogs.slice(0, 3),
        });
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRealAnalytics();
  }, [user?.store_id, supabase, settings.checkoutClicks, storeProducts]);

  if (!mounted) return null;

  const stats = [
    {
      title: 'Potensi Omzet',
      value: formatRupiah(analytics.totalPotentialRevenue),
      sub: analytics.todayRevenue > 0 ? `Hari ini: ${formatRupiah(analytics.todayRevenue)}` : 'Total akumulasi checkout',
      icon: Wallet,
      color: 'bg-primary-600 text-white',
    },
    {
      title: 'Klik Checkout (WA)',
      value: analytics.totalCheckoutCount.toString(),
      sub: analytics.todayCheckoutCount > 0 ? `+${analytics.todayCheckoutCount} masuk hari ini` : `${analytics.weeklyCheckoutCount} klik minggu ini`,
      icon: MessageCircle,
      color: 'bg-[#25D366] text-white',
    },
    {
      title: 'Produk Dipesan',
      value: `${analytics.totalItemsSold} Unit`,
      sub: `${catalogStats.totalProducts} produk di katalog`,
      icon: ShoppingBag,
      color: 'bg-emerald-600 text-white',
    },
    {
      title: 'Kesehatan Katalog',
      value: `${catalogStats.activeProducts} Aktif`,
      sub: catalogStats.outOfStockCount > 0 ? `${catalogStats.outOfStockCount} stok habis` : 'Semua stok tersedia',
      icon: Package,
      color: catalogStats.outOfStockCount > 0 ? 'bg-orange-500 text-white' : 'bg-gray-900 text-white',
      href: '/dashboard/products',
      isWarning: catalogStats.outOfStockCount > 0,
    },
  ];

  const handleCopyLink = () => {
    const baseUrl = getSiteUrl();
    navigator.clipboard.writeText(`${baseUrl}/${settings.storeSlug}`);
    localStorage.setItem('tokowa-shared-link', '1');
    setHasSharedLink(true);
    setCopied(true);
    showToast('Link toko disalin! Siap dipasang di bio IG, TikTok, atau WhatsApp.', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const onboardingSteps = [
    {
      title: 'Tambah Produk Pertama',
      desc: 'Unggah produk atau impor cepat via Excel agar etalase siap dikunjungi.',
      done: catalogStats.totalProducts > 0,
      href: '/dashboard/products',
      cta: 'Kelola Produk',
    },
    {
      title: 'Lengkapi Identitas & Asal Pengiriman',
      desc: 'Pasang logo/bio toko dan pilih kota asal untuk fitur Cek Ongkir otomatis.',
      done: Boolean((settings.logoUrl || settings.storeDescription) && settings.originCityId),
      href: '/dashboard/settings',
      cta: 'Buka Pengaturan',
    },
    {
      title: 'Bagikan Link Toko atau QR Code',
      desc: 'Sebarkan tautan toko Anda ke WhatsApp, Instagram, atau cetak QR kemasan.',
      done: hasSharedLink || analytics.totalCheckoutCount > 0,
      href: '/dashboard/marketing',
      cta: 'Alat Marketing',
    },
  ];

  const completedSteps = onboardingSteps.filter((s) => s.done).length;
  const showOnboarding = !loading && !hideChecklist && completedSteps < onboardingSteps.length;
  const dynamicTip =
    catalogStats.totalProducts === 0
      ? 'Etalase Anda belum memiliki produk. Mulai tambahkan 3–5 produk terlaris atau impor massal dari Excel agar calon pembeli langsung bisa checkout.'
      : catalogStats.outOfStockCount > 0
        ? `Ada ${catalogStats.outOfStockCount} produk dengan stok 0 Unit. Segera perbarui stok langsung lewat tombol +/- di menu Produk Saya agar pembeli tidak kecewa.`
        : analytics.topProducts[0]
          ? `Produk "${analytics.topProducts[0].name}" sedang paling diminati! Aktifkan harga promo Flash Sale atau bagikan QR Toko Anda di Status WhatsApp untuk mendongkrak repeat order.`
          : 'Pasang link TokoWA Anda di bio Instagram, TikTok, dan profil WhatsApp Business agar pelanggan lebih mudah berbelanja kapan saja.';

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
              Beranda {settings.storeName}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                settings.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${settings.isActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              {settings.isActive ? 'Toko Buka' : 'Toko Libur'}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Pantau performa transaksi WhatsApp dan kelola toko UMKM Anda tanpa potongan komisi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/dashboard/products"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-primary-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20 active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk
          </Link>
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-gray-900 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-gray-800 transition-colors shadow-sm active:scale-95 whitespace-nowrap"
          >
            {copied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Link Disalin!' : 'Salin Link Bio'}
          </button>
          <Link
            href={`/${settings.storeSlug}`}
            target="_blank"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors shadow-sm whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            <span className="hidden sm:inline">Lihat Toko</span>
          </Link>
        </div>
      </div>

      {/* Peringatan Stok Habis */}
      {!loading && catalogStats.outOfStockCount > 0 && (
        <div className="mb-6 bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-orange-950">
                {catalogStats.outOfStockCount} Produk Stoknya Habis (0 Unit)
              </p>
              <p className="text-xs text-orange-800 font-medium">
                Produk dengan stok 0 tidak dapat di-checkout pembeli. Perbarui stok dengan cepat di halaman produk.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/products"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-extrabold hover:bg-orange-700 transition-colors shrink-0 whitespace-nowrap"
          >
            Perbarui Stok <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Onboarding Checklist for New TokoWA Merchants */}
      {showOnboarding && (
        <div className="bg-white rounded-3xl border border-primary-100 shadow-sm p-6 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary-50 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none" />
          <div className="flex items-start justify-between gap-4 mb-5 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-50 text-primary-600 rounded-2xl flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-gray-900">
                  Panduan Mulai Jualan di TokoWA ({completedSteps}/{onboardingSteps.length} Selesai)
                </h2>
                <p className="text-xs text-gray-500 font-medium mt-0.5">
                  Selesaikan langkah berikut agar toko Anda siap menerima pesanan via WhatsApp.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('tokowa-hide-onboarding', '1');
                setHideChecklist(true);
              }}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              aria-label="Sembunyikan panduan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-5">
            <div
              className="bg-primary-500 h-full transition-all duration-500"
              style={{ width: `${(completedSteps / onboardingSteps.length) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative z-10">
            {onboardingSteps.map((step) => (
              <Link
                key={step.title}
                href={step.href}
                className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                  step.done
                    ? 'bg-primary-50/40 border-primary-100'
                    : 'bg-gray-50/70 border-gray-100 hover:border-primary-200 hover:bg-white'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {step.done ? (
                    <CheckCircle2 className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3 className={`text-sm font-bold ${step.done ? 'text-primary-700 line-through' : 'text-gray-900'}`}>
                      {step.title}
                    </h3>
                    <p className="text-xs text-gray-500 font-medium mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
                {!step.done && (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-primary-600">
                    {step.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Stats Board */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
        {loading
          ? [...Array(4)].map((_, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm animate-pulse space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gray-200" />
                <div className="h-3 w-20 bg-gray-200 rounded" />
                <div className="h-6 w-28 bg-gray-200 rounded" />
              </div>
            ))
          : stats.map((stat, idx) => {
              const Icon = stat.icon;
              const content = (
                <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 flex flex-col justify-between gap-3 h-full hover:shadow-md transition-all duration-300 hover:border-primary-100">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`${stat.color} w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shadow-sm shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {stat.href && (
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-primary-600 transition-colors" />
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] sm:text-xs font-bold text-gray-400 tracking-wide">{stat.title}</p>
                    <p className="text-lg sm:text-2xl font-extrabold tracking-tight mt-0.5 text-gray-900 truncate">{stat.value}</p>
                    <p className={`text-[11px] font-bold mt-1 ${stat.isWarning ? 'text-orange-600' : 'text-gray-500'}`}>
                      {stat.sub}
                    </p>
                  </div>
                </div>
              );

              return stat.href ? (
                <Link key={idx} href={stat.href} className="group block">
                  {content}
                </Link>
              ) : (
                <div key={idx}>{content}</div>
              );
            })}
      </div>

      {/* Analytics Graph Simulation */}
      <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">Analitik Checkout (Minggu Ini)</h2>
            <p className="text-sm text-gray-500 font-medium mt-1">Volume klik &ldquo;Checkout WA&rdquo; dari total pengunjung Anda.</p>
          </div>
          <div className="bg-primary-50 text-primary-700 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <TrendingUp className="w-4 h-4 shrink-0" /> {analytics.weeklyCheckoutCount} Klik (7 Hari)
          </div>
        </div>

        {/* CSS Chart Rendering */}
        <div className="flex items-end gap-2 md:gap-4 h-56 sm:h-64 border-b-2 border-gray-100 pb-2 relative">
          <div className="absolute left-0 bottom-full h-full w-full flex flex-col justify-between text-xs text-gray-300 pointer-events-none">
            <div className="border-b border-gray-100/50 w-full h-0 text-right pr-2">
              {analytics.dailyStats.length > 0 ? Math.max(...analytics.dailyStats.map((d) => d.count)) : 10}
            </div>
            <div className="border-b border-gray-100/50 w-full h-0 text-right pr-2">0</div>
          </div>

          {analytics.dailyStats.map((d, i) => (
            <div key={i} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 relative group z-10">
              {d.count > 0 && (
                <span className="text-[10px] font-black text-primary-700 bg-primary-50 px-1.5 py-0.5 rounded">
                  {d.count}
                </span>
              )}
              <div
                className={`w-full max-w-[40px] md:max-w-[56px] min-h-[6px] rounded-t-lg transition-all duration-700 ${
                  d.count === 0
                    ? 'bg-gray-100'
                    : i === 6
                      ? 'bg-gradient-to-t from-primary-500 to-[#25D366]'
                      : 'bg-gradient-to-t from-primary-300 to-primary-400'
                }`}
                style={{ height: d.count > 0 ? d.h : '6px' }}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 md:gap-4 mt-4 px-2">
          {analytics.dailyStats.map((d) => (
            <div key={d.day} className="flex-1 text-center text-[10px] md:text-xs font-bold text-gray-400">{d.day.substring(0, 3)}</div>
          ))}
        </div>
      </div>

      {/* Bottom 2-Column Insights & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">3 Produk Terlaris</h2>
                <p className="text-xs text-gray-400 font-bold mt-0.5">Berdasarkan klik checkout pembeli</p>
              </div>
              <Link
                href="/dashboard/products"
                className="text-xs font-extrabold text-primary-600 hover:text-primary-700 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Lihat Produk <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {analytics.topProducts.length === 0 ? (
              <div className="py-10 text-center text-gray-400">
                <Package className="w-10 h-10 mx-auto mb-2 opacity-25" />
                <p className="text-sm font-bold text-gray-500">Belum ada data produk terlaris.</p>
                <p className="text-xs text-gray-400 mt-1 mb-4">Produk yang paling sering di-checkout via WhatsApp akan tampil di sini.</p>
                <Link
                  href="/dashboard/products"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-50 text-primary-700 text-xs font-extrabold hover:bg-primary-100 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Kelola Produk
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {analytics.topProducts.map((product, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                    <div className="relative">
                      {product.image ? (
                        <img src={product.image} alt={product.name} className="w-14 h-14 rounded-lg object-cover bg-gray-50" />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Package className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="absolute -top-2 -left-2 w-6 h-6 bg-primary-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                        {i + 1}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-gray-900 line-clamp-1">{product.name}</h3>
                      <p className="text-xs text-gray-500 font-medium">{formatRupiah(product.price)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-primary-600">{product.quantity}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Terpesan</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {/* Checkout Terbaru Card */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">Checkout Terbaru (WA)</h2>
                <p className="text-xs text-gray-400 font-bold mt-0.5">3 aktivitas checkout terakhir</p>
              </div>
              <Link
                href="/dashboard/orders"
                className="text-xs font-extrabold text-primary-600 hover:text-primary-700 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Semua Order <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {analytics.recentOrders.length === 0 ? (
              <div className="py-6 text-center bg-gray-50/70 rounded-2xl border border-dashed border-gray-200 px-4">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 text-[#25D366]/60" />
                <p className="text-sm font-bold text-gray-700">Belum ada checkout masuk</p>
                <p className="text-xs text-gray-500 mt-1 mb-3">Bagikan QR Code atau link etalase Anda agar pembeli mulai memesan via WhatsApp.</p>
                <Link
                  href="/dashboard/marketing"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-extrabold text-gray-700 hover:border-primary-300 hover:text-primary-700 transition-colors"
                >
                  Buka Marketing &amp; QR
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {analytics.recentOrders.map((order) => (
                  <Link
                    key={order.id}
                    href="/dashboard/orders"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50/80 hover:bg-primary-50/50 border border-gray-100 hover:border-primary-100 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#16A34A] flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-gray-900 font-mono">
                          #{order.id.substring(0, 8).toUpperCase()} • {order.items_count} Item
                        </p>
                        <p className="text-[11px] text-gray-500 font-medium truncate">
                          {new Date(order.created_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-primary-600 shrink-0">
                      {formatRupiah(order.total_price)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Dynamic Tip Section */}
          <div className="bg-gradient-to-br from-emerald-700 via-primary-600 to-primary-700 rounded-2xl p-6 text-white shadow-lg shadow-primary-500/20 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-extrabold mb-2">Tips Pintar TokoWA 💡</h2>
              <p className="text-emerald-50 leading-relaxed text-sm font-medium">{dynamicTip}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-white/20 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <p className="text-xs font-bold italic text-emerald-50/90">
                &ldquo;Konsistensi etalase dan respon cepat di WhatsApp adalah kunci omzet UMKM.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
