"use client";

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Store,
  Package,
  MessageCircle,
  ExternalLink,
  Loader2,
  CheckCircle2,
  Search,
  RefreshCw,
  Megaphone,
  Trash2,
  ToggleLeft,
  ToggleRight,
  LogIn,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  Power,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { createClient } from '../../lib/supabase/client';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { isMockMode, normalizeWhatsAppNumber } from '../../lib/env';
import {
  type AdminAnnouncementRecord,
  type AdminStoreRecord,
  buildImpersonationPayloads,
  formatAdminRupiah,
} from '../../lib/admin';
import AdminMessageModal from '../../components/AdminMessageModal';

interface ProductLite {
  id: string;
  store_id: string;
  category: string | null;
}

interface CheckoutLogLite {
  id: string;
  store_id: string;
  total_price: number;
  created_at: string;
}

type FilterTab = 'all' | 'active' | 'inactive' | 'verified';

export default function AdminOverviewPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState<AdminStoreRecord[]>([]);
  const [products, setProducts] = useState<ProductLite[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogLite[]>([]);
  const [announcements, setAnnouncements] = useState<AdminAnnouncementRecord[]>([]);

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [busyStoreId, setBusyStoreId] = useState<string | null>(null);

  // Global broadcast state
  const [announcementText, setAnnouncementText] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [busyAnnId, setBusyAnnId] = useState<string | null>(null);

  // Messaging modal state
  const [messagingStore, setMessagingStore] = useState<AdminStoreRecord | null>(null);
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const { impersonate } = useAuthStore();
  const { updateSettings } = useSettingsStore();
  const { showToast, askConfirm } = useFeedbackStore();

  const fetchData = useCallback(async () => {
    setLoading(true);

    if (isMockMode()) {
      const mockStores: AdminStoreRecord[] = [
        {
          id: '1',
          store_name: 'Toko Sejahtera',
          slug: 'toko-sejahtera',
          whatsapp_number: '6281234567890',
          store_description: 'Sembako harian dan kebutuhan dapur lengkap',
          logo_url: '',
          is_active: true,
          is_verified: true,
          created_at: new Date(Date.now() - 86400000 * 0.2).toISOString(),
          owner_id: 'u1',
          product_count: 2,
          order_count: 5,
          order_revenue: 425000,
        },
        {
          id: '2',
          store_name: 'Fresh Mart',
          slug: 'fresh-mart',
          whatsapp_number: '6289876543210',
          store_description: 'Sayuran segar dan buah lokal',
          logo_url: '',
          is_active: true,
          is_verified: false,
          created_at: new Date(Date.now() - 86400000 * 1.5).toISOString(),
          owner_id: 'u2',
          product_count: 2,
          order_count: 2,
          order_revenue: 140000,
        },
        {
          id: '3',
          store_name: 'Warung Barokah',
          slug: 'warung-barokah',
          whatsapp_number: '6285555123456',
          store_description: '',
          logo_url: '',
          is_active: false,
          is_verified: false,
          created_at: new Date(Date.now() - 86400000 * 2.2).toISOString(),
          owner_id: 'u3',
          product_count: 0,
          order_count: 0,
          order_revenue: 0,
        },
      ];

      setStores(mockStores);
      setProducts([
        { id: 'p1', store_id: '1', category: 'Sembako' },
        { id: 'p2', store_id: '1', category: 'Sembako' },
        { id: 'p3', store_id: '2', category: 'Sayuran' },
        { id: 'p4', store_id: '2', category: 'Buah' },
      ]);
      setCheckoutLogs([
        { id: 'c1', store_id: '1', total_price: 425000, created_at: new Date().toISOString() },
        { id: 'c2', store_id: '2', total_price: 140000, created_at: new Date().toISOString() },
      ]);
      setAnnouncements([
        {
          id: 'a1',
          content: 'Selamat datang di TokoWA! Pastikan kota asal toko sudah diisi agar cek ongkir otomatis aktif.',
          is_active: true,
          created_at: new Date().toISOString(),
        },
      ]);
      setLoading(false);
      return;
    }

    const [storesRes, productsRes, logsRes, annRes] = await Promise.all([
      supabase.from('stores').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('id, store_id, category'),
      supabase.from('checkout_logs').select('id, store_id, total_price, created_at'),
      supabase
        .from('announcements')
        .select('id, content, is_active, created_at')
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    if (storesRes.error) {
      showToast(`Gagal memuat data toko: ${storesRes.error.message}`, 'error');
    }

    const productRows = (productsRes.data || []) as ProductLite[];
    const logRows = (logsRes.data || []) as CheckoutLogLite[];

    const productCountMap: Record<string, number> = {};
    for (const item of productRows) {
      productCountMap[item.store_id] = (productCountMap[item.store_id] || 0) + 1;
    }

    const orderCountMap: Record<string, number> = {};
    const orderRevenueMap: Record<string, number> = {};
    for (const log of logRows) {
      orderCountMap[log.store_id] = (orderCountMap[log.store_id] || 0) + 1;
      orderRevenueMap[log.store_id] =
        (orderRevenueMap[log.store_id] || 0) + Number(log.total_price || 0);
    }

    const enrichedStores = ((storesRes.data || []) as AdminStoreRecord[]).map((store) => ({
      ...store,
      product_count: productCountMap[store.id] || 0,
      order_count: orderCountMap[store.id] || 0,
      order_revenue: orderRevenueMap[store.id] || 0,
    }));

    setStores(enrichedStores);
    setProducts(productRows);
    setCheckoutLogs(logRows);
    setAnnouncements((annRes.data || []) as AdminAnnouncementRecord[]);
    setLoading(false);
  }, [supabase, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleImpersonate = (store: AdminStoreRecord) => {
    const payload = buildImpersonationPayloads(store);
    impersonate(payload.user);
    updateSettings(payload.settings);
    localStorage.setItem('merchant_token', store.slug);
    showToast(`Membuka dashboard ${store.store_name}...`, 'info');
    router.push('/dashboard');
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = announcementText.trim();
    if (!content) return;
    setIsPublishing(true);

    if (isMockMode()) {
      setAnnouncements((prev) => [
        { id: `mock-${Date.now()}`, content, is_active: true, created_at: new Date().toISOString() },
        ...prev,
      ]);
      showToast('Pengumuman berhasil diterbitkan (mode simulasi).', 'success');
      setAnnouncementText('');
      setIsPublishing(false);
      return;
    }

    const { data, error } = await supabase
      .from('announcements')
      .insert([{ content, is_active: true }])
      .select('id, content, is_active, created_at')
      .single();

    if (error) {
      showToast(`Gagal menerbitkan pengumuman: ${error.message}`, 'error');
    } else if (data) {
      setAnnouncements((prev) => [data as AdminAnnouncementRecord, ...prev.slice(0, 4)]);
      showToast('Pengumuman berhasil diterbitkan ke seluruh dashboard toko!', 'success');
      setAnnouncementText('');
    }
    setIsPublishing(false);
  };

  const toggleAnnouncementActive = async (ann: AdminAnnouncementRecord) => {
    setBusyAnnId(ann.id);
    if (isMockMode()) {
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === ann.id ? { ...a, is_active: !ann.is_active } : a))
      );
      showToast(`Pengumuman ${!ann.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
      setBusyAnnId(null);
      return;
    }

    const { error } = await supabase
      .from('announcements')
      .update({ is_active: !ann.is_active })
      .eq('id', ann.id);

    if (error) {
      showToast(`Gagal memperbarui pengumuman: ${error.message}`, 'error');
    } else {
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === ann.id ? { ...a, is_active: !ann.is_active } : a))
      );
      showToast(`Pengumuman ${!ann.is_active ? 'ditampilkan kembali' : 'disembunyikan'}.`, 'success');
    }
    setBusyAnnId(null);
  };

  const deleteAnnouncement = async (ann: AdminAnnouncementRecord) => {
    const confirmed = await askConfirm({
      title: 'Hapus Pengumuman Global?',
      message: 'Pengumuman ini tidak akan lagi muncul di dashboard seller manapun.',
      confirmText: 'Hapus',
      variant: 'danger',
    });
    if (!confirmed) return;

    setBusyAnnId(ann.id);
    if (isMockMode()) {
      setAnnouncements((prev) => prev.filter((a) => a.id !== ann.id));
      showToast('Pengumuman dihapus.', 'info');
      setBusyAnnId(null);
      return;
    }

    const { error } = await supabase.from('announcements').delete().eq('id', ann.id);
    if (error) {
      showToast(`Gagal menghapus pengumuman: ${error.message}`, 'error');
    } else {
      setAnnouncements((prev) => prev.filter((a) => a.id !== ann.id));
      showToast('Pengumuman berhasil dihapus.', 'info');
    }
    setBusyAnnId(null);
  };

  const handleSendMessage = async (title: string, message: string) => {
    if (!messagingStore) return;
    setIsSendingMessage(true);

    if (isMockMode()) {
      showToast(`Pesan terkirim ke ${messagingStore.store_name}.`, 'success');
      setMessagingStore(null);
      setIsSendingMessage(false);
      return;
    }

    const { error } = await supabase.from('store_notifications').insert([
      {
        store_id: messagingStore.id,
        title,
        message,
      },
    ]);

    if (error) {
      showToast(`Gagal mengirim notifikasi: ${error.message}`, 'error');
    } else {
      showToast(`Notifikasi berhasil dikirim ke ${messagingStore.store_name}!`, 'success');
      setMessagingStore(null);
    }
    setIsSendingMessage(false);
  };

  const toggleVerified = async (store: AdminStoreRecord) => {
    setBusyStoreId(store.id);
    const nextValue = !store.is_verified;

    if (isMockMode()) {
      setStores((prev) =>
        prev.map((s) => (s.id === store.id ? { ...s, is_verified: nextValue } : s))
      );
      showToast(
        `${store.store_name} ${nextValue ? 'ditandai Terverifikasi' : 'verifikasi dicabut'}.`,
        'success'
      );
      setBusyStoreId(null);
      return;
    }

    const { error } = await supabase
      .from('stores')
      .update({ is_verified: nextValue })
      .eq('id', store.id);

    if (error) {
      showToast(`Gagal mengubah verifikasi: ${error.message}`, 'error');
    } else {
      setStores((prev) =>
        prev.map((s) => (s.id === store.id ? { ...s, is_verified: nextValue } : s))
      );
      showToast(
        `${store.store_name} ${nextValue ? 'ditandai Terverifikasi' : 'verifikasi dicabut'}.`,
        'success'
      );
    }
    setBusyStoreId(null);
  };

  const toggleStoreActive = async (store: AdminStoreRecord) => {
    setBusyStoreId(store.id);
    const nextStatus = !store.is_active;

    if (isMockMode()) {
      setStores((prev) =>
        prev.map((s) => (s.id === store.id ? { ...s, is_active: nextStatus } : s))
      );
      showToast(`Toko ${store.store_name} ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
      setBusyStoreId(null);
      return;
    }

    const { error } = await supabase
      .from('stores')
      .update({ is_active: nextStatus })
      .eq('id', store.id);

    if (error) {
      showToast(`Gagal mengubah status toko: ${error.message}`, 'error');
    } else {
      setStores((prev) =>
        prev.map((s) => (s.id === store.id ? { ...s, is_active: nextStatus } : s))
      );
      showToast(`Toko ${store.store_name} ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
    }
    setBusyStoreId(null);
  };

  const analytics = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const growth = days.map((day) => ({
      date: new Date(day).toLocaleDateString('id-ID', { weekday: 'short' }),
      count: stores.filter((s) => s.created_at.startsWith(day)).length,
    }));

    const catMap: Record<string, number> = {};
    for (const p of products) {
      const cat = p.category?.trim() || 'Lainnya';
      catMap[cat] = (catMap[cat] || 0) + 1;
    }
    const categories = Object.entries(catMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const totalRevenue = checkoutLogs.reduce(
      (sum, log) => sum + Number(log.total_price || 0),
      0
    );

    return { growth, categories, totalRevenue };
  }, [stores, products, checkoutLogs]);

  const activeCount = stores.filter((s) => s.is_active).length;
  const inactiveCount = stores.length - activeCount;
  const verifiedCount = stores.filter((s) => s.is_verified).length;
  const newStoresWeek = analytics.growth.reduce((sum, item) => sum + item.count, 0);

  const filteredStores = stores.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      s.store_name.toLowerCase().includes(q) ||
      s.slug.toLowerCase().includes(q) ||
      s.whatsapp_number.includes(search);

    if (!matchesSearch) return false;
    if (filterTab === 'active') return s.is_active;
    if (filterTab === 'inactive') return !s.is_active;
    if (filterTab === 'verified') return s.is_verified;
    return true;
  });

  const stats = [
    {
      title: 'Total Toko UMKM',
      value: stores.length.toString(),
      sub: `${verifiedCount} terverifikasi • ${inactiveCount} libur`,
      icon: Store,
      color: 'bg-primary-600 text-white',
    },
    {
      title: 'Toko Aktif',
      value: activeCount.toString(),
      sub:
        stores.length > 0
          ? `${Math.round((activeCount / stores.length) * 100)}% toko beroperasi`
          : 'Belum ada toko',
      icon: Power,
      color: 'bg-[#25D366] text-white',
    },
    {
      title: 'Total Produk Katalog',
      value: `${products.length} Item`,
      sub: `Rata-rata ${stores.length > 0 ? (products.length / stores.length).toFixed(1) : '0'} produk/toko`,
      icon: Package,
      color: 'bg-emerald-600 text-white',
    },
    {
      title: 'Aktivitas Order (WA)',
      value: `${checkoutLogs.length} Klik`,
      sub: `Estimasi ${formatAdminRupiah(analytics.totalRevenue)}`,
      icon: MessageCircle,
      color: 'bg-gray-900 text-white',
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-36">
        <Loader2 className="w-10 h-10 text-primary-600 animate-spin mb-3" />
        <p className="text-sm text-gray-500 font-bold">Memuat ringkasan platform TokoWA...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header matching TokoWA Merchant */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
              Ringkasan Platform TokoWA
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-green-100 text-green-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              {activeCount} Toko Aktif
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Pantau pertumbuhan toko UMKM, aktivitas order WhatsApp, dan kelola pengumuman global seller.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Muat Ulang
          </button>
          <Link
            href="/admin/stores"
            className="flex items-center gap-1.5 px-4 py-2 bg-primary-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20"
          >
            <Store className="w-4 h-4" />
            Kelola Semua Toko
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 flex flex-col justify-between gap-3 hover:shadow-md hover:border-primary-100 transition-all"
            >
              <div
                className={`${stat.color} w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shadow-sm shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-gray-400 tracking-wide">
                  {stat.title}
                </p>
                <p className="text-lg sm:text-2xl font-extrabold tracking-tight mt-0.5 text-gray-900 truncate">
                  {stat.value}
                </p>
                <p className="text-[11px] font-bold mt-1 text-gray-500 truncate">{stat.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Growth Chart & Global Broadcast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Store Growth Chart */}
        <div className="lg:col-span-7 bg-white border border-gray-100 rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-extrabold text-gray-900 text-base sm:text-lg">
                  Pendaftaran Toko Baru (7 Hari)
                </h2>
                <p className="text-xs text-gray-500 font-medium mt-0.5">
                  Tren toko baru yang bergabung di TokoWA dalam seminggu terakhir.
                </p>
              </div>
              <span className="text-xs font-extrabold text-primary-700 bg-primary-50 border border-primary-100 px-3 py-1 rounded-full">
                +{newStoresWeek} Toko Baru
              </span>
            </div>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.growth} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminStoreGrowth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16a34a" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#9ca3af', fontWeight: 700 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#9ca3af', fontWeight: 700 }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value ?? 0} Toko`, 'Pendaftar']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 700,
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#16a34a"
                    fill="url(#adminStoreGrowth)"
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {analytics.categories.length > 0 && (
            <div className="mt-5 pt-4 border-t border-gray-100">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                Kategori Produk Terbanyak
              </p>
              <div className="flex flex-wrap gap-2">
                {analytics.categories.map((cat) => (
                  <span
                    key={cat.name}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gray-50 border border-gray-100 text-xs font-bold text-gray-700"
                  >
                    <span>{cat.name}</span>
                    <span className="text-primary-600 font-extrabold">{cat.value}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Global Broadcast Panel */}
        <div className="lg:col-span-5 bg-white border border-gray-100 rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-gray-900 text-base sm:text-lg leading-tight">
                Pengumuman Global
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                Tampil sebagai banner atas di dashboard semua penjual.
              </p>
            </div>
          </div>

          <form onSubmit={handleBroadcast} className="space-y-3">
            <textarea
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Contoh: Fitur Flash Sale dan Impor Excel sudah aktif! Cek di menu Produk Saya."
              rows={3}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-900 placeholder-gray-400 font-medium outline-none focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 transition-all resize-none"
            />
            <button
              type="submit"
              disabled={isPublishing || !announcementText.trim()}
              className="w-full bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm shadow-primary-600/20 transition-all flex items-center justify-center gap-2"
            >
              {isPublishing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Megaphone className="w-4 h-4" />
              )}
              Terbitkan Pengumuman
            </button>
          </form>

          {announcements.length > 0 && (
            <div className="mt-5 pt-4 border-t border-gray-100 space-y-2.5">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Riwayat Pengumuman Terbaru
              </p>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                      ann.is_active
                        ? 'bg-primary-50/40 border-primary-100 text-gray-800'
                        : 'bg-gray-50 border-gray-100 text-gray-500'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug line-clamp-2">{ann.content}</p>
                      <span
                        className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          ann.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {ann.is_active ? 'Sedang Tayang' : 'Disembunyikan'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleAnnouncementActive(ann)}
                        disabled={busyAnnId === ann.id}
                        title={ann.is_active ? 'Sembunyikan banner' : 'Tayangkan lagi'}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-white hover:text-primary-600 transition-colors"
                      >
                        {ann.is_active ? (
                          <ToggleRight className="w-4 h-4 text-primary-600" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAnnouncement(ann)}
                        disabled={busyAnnId === ann.id}
                        title="Hapus pengumuman"
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Store List Overview */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">Daftar Toko Terdaftar</h2>
            <p className="text-xs text-gray-500 font-medium mt-0.5">
              Aktifkan toko, beri lencana verifikasi, kirim pesan, atau masuk ke dashboard toko untuk bantu seller.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari toko, slug, atau WA..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-64 pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 placeholder-gray-400 font-medium outline-none focus:bg-white focus:border-primary-500 transition-all"
              />
            </div>

            <div className="flex bg-gray-100 rounded-xl p-1 overflow-x-auto">
              {(
                [
                  { id: 'all', label: `Semua (${stores.length})` },
                  { id: 'active', label: `Aktif (${activeCount})` },
                  { id: 'inactive', label: `Off (${inactiveCount})` },
                  { id: 'verified', label: `Verified (${verifiedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    filterTab === tab.id
                      ? 'bg-white text-primary-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[11px] font-extrabold text-gray-400 uppercase tracking-wider bg-gray-50/70 border-b border-gray-100">
                <th className="px-6 py-3.5">Toko &amp; Kontak</th>
                <th className="px-4 py-3.5 text-center">Produk</th>
                <th className="px-4 py-3.5 text-center">Order WA</th>
                <th className="px-4 py-3.5 text-center">Verified</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredStores.map((store) => {
                const waDigits = normalizeWhatsAppNumber(store.whatsapp_number);
                const isBusy = busyStoreId === store.id;
                return (
                  <tr key={store.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center font-extrabold text-primary-700 shrink-0 overflow-hidden">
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
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-gray-900 text-sm truncate">
                              {store.store_name}
                            </p>
                            {store.is_verified && (
                              <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500 font-medium mt-0.5">
                            <span className="font-mono">/{store.slug}</span>
                            <span>•</span>
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-primary-600 transition-colors"
                            >
                              {store.whatsapp_number}
                            </a>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center font-bold text-gray-700 text-sm">
                      {store.product_count || 0}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-700">
                        {store.order_count || 0}x
                      </span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <button
                        type="button"
                        onClick={() => toggleVerified(store)}
                        disabled={isBusy}
                        title={store.is_verified ? 'Cabut lencana Verified' : 'Verifikasi toko'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 ${
                          store.is_verified
                            ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {store.is_verified ? 'Ya' : 'Belum'}
                      </button>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <button
                        type="button"
                        onClick={() => toggleStoreActive(store)}
                        disabled={isBusy}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold transition-colors disabled:opacity-50 ${
                          store.is_active
                            ? 'bg-green-100 text-green-700 hover:bg-green-200/70'
                            : 'bg-red-100 text-red-700 hover:bg-red-200/70'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            store.is_active ? 'bg-green-600' : 'bg-red-600'
                          }`}
                        />
                        {store.is_active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setMessagingStore(store)}
                          className="inline-flex items-center gap-1 text-xs font-bold bg-gray-100 text-gray-700 px-2.5 py-1.5 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Pesan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleImpersonate(store)}
                          className="inline-flex items-center gap-1 text-xs font-bold bg-primary-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          Masuk
                        </button>
                        <Link
                          href={`/${store.slug}`}
                          target="_blank"
                          title="Buka halaman etalase"
                          className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-gray-100">
          {filteredStores.map((store) => {
            const isBusy = busyStoreId === store.id;
            return (
              <div key={store.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center font-extrabold text-primary-700 shrink-0 overflow-hidden">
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
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-gray-900 text-sm truncate">
                          {store.store_name}
                        </p>
                        {store.is_verified && (
                          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-gray-500 font-medium truncate">
                        /{store.slug} • {store.product_count || 0} produk • {store.order_count || 0} order WA
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStoreActive(store)}
                    disabled={isBusy}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                      store.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {store.is_active ? 'Aktif' : 'Off'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMessagingStore(store)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Pesan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleImpersonate(store)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-primary-600 text-white rounded-xl text-xs font-bold"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Masuk Toko
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVerified(store)}
                    disabled={isBusy}
                    className={`py-2 px-3 rounded-xl text-xs font-bold ${
                      store.is_verified ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href={`/${store.slug}`}
                    target="_blank"
                    className="py-2 px-3 bg-gray-100 text-gray-600 rounded-xl text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {filteredStores.length === 0 && (
          <div className="py-12 text-center">
            <Store className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-gray-500">
              Tidak ada toko yang cocok dengan pencarian atau filter.
            </p>
          </div>
        )}

        <div className="px-6 py-4 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-gray-500">
          <span>
            Menampilkan {filteredStores.length} dari {stores.length} toko
          </span>
          <Link
            href="/admin/stores"
            className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 font-extrabold"
          >
            Kelola Detail &amp; Hapus Toko <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <AdminMessageModal
        store={messagingStore}
        sending={isSendingMessage}
        onClose={() => setMessagingStore(null)}
        onSubmit={handleSendMessage}
      />
    </div>
  );
}
