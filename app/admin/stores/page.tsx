"use client";

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Store,
  Package,
  Search,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  Loader2,
  Trash2,
  Eye,
  ArrowLeft,
  Phone,
  Calendar,
  FileText,
  ShoppingBag,
  CheckCircle2,
  ShieldCheck,
  MessageSquare,
  LogIn,
  MessageCircle,
} from 'lucide-react';
import { createClient } from '../../../lib/supabase/client';
import { useAuthStore } from '../../../store/useAuthStore';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { isMockMode, normalizeWhatsAppNumber } from '../../../lib/env';
import {
  type AdminStoreRecord,
  buildImpersonationPayloads,
  formatAdminRupiah,
} from '../../../lib/admin';
import AdminMessageModal from '../../../components/AdminMessageModal';

interface ProductData {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string | null;
  image_url: string | null;
  is_active: boolean;
}

type StatusFilter = 'all' | 'active' | 'inactive' | 'verified';

export default function AdminStoresPage() {
  const supabase = createClient();
  const router = useRouter();
  const { impersonate } = useAuthStore();
  const { updateSettings } = useSettingsStore();
  const { showToast, askConfirm } = useFeedbackStore();

  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState<AdminStoreRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');

  const [toggling, setToggling] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const [selectedStore, setSelectedStore] = useState<AdminStoreRecord | null>(null);
  const [storeProducts, setStoreProducts] = useState<ProductData[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [messagingStore, setMessagingStore] = useState<AdminStoreRecord | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);

    if (isMockMode()) {
      setStores([
        {
          id: '1',
          store_name: 'Toko Sejahtera',
          slug: 'toko-sejahtera',
          whatsapp_number: '6281234567890',
          store_description: 'Toko sembako murah dan lengkap',
          logo_url: '',
          is_active: true,
          is_verified: true,
          created_at: new Date().toISOString(),
          owner_id: 'u1',
          product_count: 24,
          order_count: 14,
          order_revenue: 1250000,
        },
        {
          id: '2',
          store_name: 'Fresh Mart',
          slug: 'fresh-mart',
          whatsapp_number: '6289876543210',
          store_description: 'Sayur dan buah segar setiap hari',
          logo_url: '',
          is_active: true,
          is_verified: false,
          created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
          owner_id: 'u2',
          product_count: 18,
          order_count: 6,
          order_revenue: 410000,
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
          created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
          owner_id: 'u3',
          product_count: 5,
          order_count: 0,
          order_revenue: 0,
        },
      ]);
      setLoading(false);
      return;
    }

    const [storesRes, productsRes, logsRes] = await Promise.all([
      supabase.from('stores').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('id, store_id'),
      supabase.from('checkout_logs').select('id, store_id, total_price'),
    ]);

    if (storesRes.error) {
      showToast(`Gagal memuat daftar toko: ${storesRes.error.message}`, 'error');
    }

    const productCounts: Record<string, number> = {};
    for (const p of productsRes.data || []) {
      productCounts[p.store_id] = (productCounts[p.store_id] || 0) + 1;
    }

    const orderCounts: Record<string, number> = {};
    const orderRevenues: Record<string, number> = {};
    for (const log of logsRes.data || []) {
      orderCounts[log.store_id] = (orderCounts[log.store_id] || 0) + 1;
      orderRevenues[log.store_id] =
        (orderRevenues[log.store_id] || 0) + Number(log.total_price || 0);
    }

    const storesWithCounts = ((storesRes.data || []) as AdminStoreRecord[]).map((store) => ({
      ...store,
      product_count: productCounts[store.id] || 0,
      order_count: orderCounts[store.id] || 0,
      order_revenue: orderRevenues[store.id] || 0,
    }));

    setStores(storesWithCounts);
    setLoading(false);
  }, [supabase, showToast]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleImpersonate = (store: AdminStoreRecord) => {
    const payload = buildImpersonationPayloads(store);
    impersonate(payload.user);
    updateSettings(payload.settings);
    localStorage.setItem('merchant_token', store.slug);
    showToast(`Membuka dashboard ${store.store_name}...`, 'info');
    router.push('/dashboard');
  };

  const toggleStoreActive = async (storeId: string, currentStatus: boolean) => {
    setToggling(storeId);
    const nextStatus = !currentStatus;

    if (isMockMode()) {
      setStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, is_active: nextStatus } : s)));
      if (selectedStore?.id === storeId) {
        setSelectedStore((prev) => (prev ? { ...prev, is_active: nextStatus } : null));
      }
      showToast(`Toko ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
      setToggling(null);
      return;
    }

    const { error } = await supabase.from('stores').update({ is_active: nextStatus }).eq('id', storeId);
    if (!error) {
      setStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, is_active: nextStatus } : s)));
      if (selectedStore?.id === storeId) {
        setSelectedStore((prev) => (prev ? { ...prev, is_active: nextStatus } : null));
      }
      showToast(`Toko ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
    } else {
      showToast(`Gagal mengubah status toko: ${error.message}`, 'error');
    }
    setToggling(null);
  };

  const toggleVerified = async (storeId: string, currentVerified: boolean) => {
    setVerifying(storeId);
    const nextVerified = !currentVerified;

    if (isMockMode()) {
      setStores((prev) =>
        prev.map((s) => (s.id === storeId ? { ...s, is_verified: nextVerified } : s))
      );
      if (selectedStore?.id === storeId) {
        setSelectedStore((prev) => (prev ? { ...prev, is_verified: nextVerified } : null));
      }
      showToast(
        nextVerified ? 'Lencana Terverifikasi diaktifkan.' : 'Lencana Terverifikasi dicabut.',
        'success'
      );
      setVerifying(null);
      return;
    }

    const { error } = await supabase
      .from('stores')
      .update({ is_verified: nextVerified })
      .eq('id', storeId);

    if (!error) {
      setStores((prev) =>
        prev.map((s) => (s.id === storeId ? { ...s, is_verified: nextVerified } : s))
      );
      if (selectedStore?.id === storeId) {
        setSelectedStore((prev) => (prev ? { ...prev, is_verified: nextVerified } : null));
      }
      showToast(
        nextVerified ? 'Lencana Terverifikasi diaktifkan.' : 'Lencana Terverifikasi dicabut.',
        'success'
      );
    } else {
      showToast(`Gagal mengubah verifikasi: ${error.message}`, 'error');
    }
    setVerifying(null);
  };

  const deleteStore = async (storeId: string, storeName: string) => {
    const confirmed = await askConfirm({
      title: `Hapus Permanen "${storeName}"?`,
      message:
        'Semua produk, riwayat checkout, dan akses toko ini akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.',
      confirmText: 'Hapus Permanen',
      variant: 'danger',
    });
    if (!confirmed) return;

    setDeleting(storeId);

    if (isMockMode()) {
      setStores((prev) => prev.filter((s) => s.id !== storeId));
      if (selectedStore?.id === storeId) setSelectedStore(null);
      showToast(`Toko "${storeName}" telah dihapus.`, 'info');
      setDeleting(null);
      return;
    }

    const { error } = await supabase.from('stores').delete().eq('id', storeId);
    if (!error) {
      setStores((prev) => prev.filter((s) => s.id !== storeId));
      if (selectedStore?.id === storeId) setSelectedStore(null);
      showToast(`Toko "${storeName}" telah dihapus.`, 'info');
    } else {
      showToast(`Gagal menghapus toko: ${error.message}`, 'error');
    }
    setDeleting(null);
  };

  const handleSendMessage = async (title: string, message: string) => {
    if (!messagingStore) return;
    setSendingMessage(true);

    if (isMockMode()) {
      showToast(`Notifikasi terkirim ke ${messagingStore.store_name}.`, 'success');
      setMessagingStore(null);
      setSendingMessage(false);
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
      showToast(`Gagal mengirim pesan: ${error.message}`, 'error');
    } else {
      showToast(`Notifikasi berhasil dikirim ke ${messagingStore.store_name}!`, 'success');
      setMessagingStore(null);
    }
    setSendingMessage(false);
  };

  const viewStoreDetail = async (store: AdminStoreRecord) => {
    setSelectedStore(store);
    setLoadingProducts(true);

    if (isMockMode()) {
      setStoreProducts([
        {
          id: 'p1',
          name: 'Beras Premium 5kg',
          price: 75000,
          stock: 50,
          category: 'Bahan Pokok',
          image_url: '',
          is_active: true,
        },
        {
          id: 'p2',
          name: 'Minyak Goreng 2L',
          price: 32000,
          stock: 30,
          category: 'Bahan Pokok',
          image_url: '',
          is_active: true,
        },
        {
          id: 'p3',
          name: 'Bayam Segar',
          price: 5000,
          stock: 0,
          category: 'Sayuran',
          image_url: '',
          is_active: false,
        },
      ]);
      setLoadingProducts(false);
      return;
    }

    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', store.id)
      .order('created_at', { ascending: false });

    setStoreProducts((data || []) as ProductData[]);
    setLoadingProducts(false);
  };

  const activeCount = stores.filter((s) => s.is_active).length;
  const inactiveCount = stores.length - activeCount;
  const verifiedCount = stores.filter((s) => s.is_verified).length;

  const filteredStores = stores.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch =
      s.store_name.toLowerCase().includes(q) ||
      s.slug.toLowerCase().includes(q) ||
      s.whatsapp_number.includes(search);

    if (!matchSearch) return false;
    if (filterStatus === 'active') return s.is_active;
    if (filterStatus === 'inactive') return !s.is_active;
    if (filterStatus === 'verified') return s.is_verified;
    return true;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-36">
        <Loader2 className="w-10 h-10 text-primary-600 animate-spin mb-3" />
        <p className="text-sm text-gray-500 font-bold">Memuat data semua toko UMKM...</p>
      </div>
    );
  }

  // Store Detail View
  if (selectedStore) {
    const waDigits = normalizeWhatsAppNumber(selectedStore.whatsapp_number);
    return (
      <>
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedStore(null)}
            className="inline-flex items-center gap-2 text-gray-600 hover:text-primary-700 bg-white border border-gray-200 hover:border-primary-300 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Toko
          </button>

          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            {/* Store Header */}
            <div className="p-5 sm:p-8 border-b border-gray-100">
              <div className="flex flex-col sm:flex-row items-start gap-5">
                <div className="w-16 h-16 shrink-0 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center font-extrabold text-2xl text-primary-700 overflow-hidden">
                  {selectedStore.logo_url ? (
                    <img
                      src={selectedStore.logo_url}
                      className="w-full h-full object-cover"
                      alt={selectedStore.store_name}
                    />
                  ) : (
                    selectedStore.store_name.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-2xl font-extrabold text-gray-900">
                      {selectedStore.store_name}
                    </h2>
                    {selectedStore.is_verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        selectedStore.is_active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          selectedStore.is_active ? 'bg-green-600' : 'bg-red-600'
                        }`}
                      />
                      {selectedStore.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  {selectedStore.store_description && (
                    <p className="text-sm text-gray-500 font-medium mt-1.5">
                      {selectedStore.store_description}
                    </p>
                  )}
                </div>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-gray-400 text-xs font-bold mb-1">
                    <FileText className="w-3.5 h-3.5" /> Tautan Etalase
                  </div>
                  <code className="text-sm text-gray-900 font-mono font-bold">
                    /{selectedStore.slug}
                  </code>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-gray-400 text-xs font-bold mb-1">
                    <Phone className="w-3.5 h-3.5" /> WhatsApp Toko
                  </div>
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary-600 hover:underline font-extrabold"
                  >
                    {selectedStore.whatsapp_number}
                  </a>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-gray-400 text-xs font-bold mb-1">
                    <ShoppingBag className="w-3.5 h-3.5" /> Katalog &amp; Order WA
                  </div>
                  <p className="text-sm text-gray-900 font-extrabold">
                    {selectedStore.product_count || 0} produk • {selectedStore.order_count || 0} klik
                  </p>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-gray-400 text-xs font-bold mb-1">
                    <Calendar className="w-3.5 h-3.5" /> Terdaftar Sejak
                  </div>
                  <p className="text-sm text-gray-900 font-bold">
                    {new Date(selectedStore.created_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={() => toggleStoreActive(selectedStore.id, selectedStore.is_active)}
                  disabled={toggling === selectedStore.id}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors disabled:opacity-50 ${
                    selectedStore.is_active
                      ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                      : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                  }`}
                >
                  {toggling === selectedStore.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : selectedStore.is_active ? (
                    <ToggleLeft className="w-4 h-4" />
                  ) : (
                    <ToggleRight className="w-4 h-4" />
                  )}
                  {selectedStore.is_active ? 'Nonaktifkan Toko' : 'Aktifkan Toko'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleVerified(selectedStore.id, selectedStore.is_verified)}
                  disabled={verifying === selectedStore.id}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors border disabled:opacity-50 ${
                    selectedStore.is_verified
                      ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {selectedStore.is_verified ? 'Batalkan Verifikasi' : 'Verifikasi Toko'}
                </button>

                <button
                  type="button"
                  onClick={() => setMessagingStore(selectedStore)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" /> Kirim Notifikasi
                </button>

                <button
                  type="button"
                  onClick={() => handleImpersonate(selectedStore)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-primary-600 text-white hover:bg-primary-700 transition-colors shadow-sm"
                >
                  <LogIn className="w-4 h-4" /> Masuk Dashboard Toko
                </button>

                <Link
                  href={`/${selectedStore.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-white text-gray-700 hover:border-primary-300 hover:text-primary-700 transition-colors border border-gray-200"
                >
                  <ExternalLink className="w-4 h-4" /> Buka Etalase
                </Link>

                <button
                  type="button"
                  onClick={() => deleteStore(selectedStore.id, selectedStore.store_name)}
                  disabled={deleting === selectedStore.id}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-white text-red-600 hover:bg-red-50 transition-colors border border-red-200 disabled:opacity-50 sm:ml-auto"
                >
                  {deleting === selectedStore.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Hapus Toko
                </button>
              </div>
            </div>

            {/* Products List */}
            <div className="p-5 sm:p-8 bg-gray-50/40">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-base font-extrabold text-gray-900">
                  Daftar Produk Etalase ({storeProducts.length})
                </h3>
                {Number(selectedStore.order_revenue || 0) > 0 && (
                  <span className="text-xs font-extrabold text-primary-700 bg-primary-50 border border-primary-100 px-3 py-1 rounded-full">
                    Potensi Order: {formatAdminRupiah(selectedStore.order_revenue || 0)}
                  </span>
                )}
              </div>

              {loadingProducts ? (
                <div className="py-12 text-center">
                  <Loader2 className="w-8 h-8 text-primary-600 animate-spin mx-auto mb-3" />
                  <p className="text-gray-500 text-sm font-medium">Memuat daftar produk...</p>
                </div>
              ) : storeProducts.length === 0 ? (
                <div className="py-12 text-center bg-white border border-gray-100 rounded-2xl">
                  <Package className="w-10 h-10 text-gray-300 mx-auto mb-2.5" />
                  <p className="text-gray-500 text-sm font-bold">
                    Toko ini belum menambahkan produk.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {storeProducts.map((product) => (
                    <div
                      key={product.id}
                      className="bg-white border border-gray-100 rounded-xl p-3.5 shadow-sm flex items-center gap-3"
                    >
                      <div className="w-12 h-12 shrink-0 rounded-xl bg-gray-100 border border-gray-100 flex items-center justify-center overflow-hidden">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            className="w-full h-full object-cover"
                            alt={product.name}
                          />
                        ) : (
                          <Package className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900 truncate">{product.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-extrabold text-primary-600">
                            {formatAdminRupiah(product.price)}
                          </span>
                          <span className="text-xs text-gray-300">•</span>
                          <span
                            className={`text-xs font-bold ${
                              product.stock > 0 ? 'text-gray-500' : 'text-red-500'
                            }`}
                          >
                            {product.stock > 0 ? `Stok ${product.stock}` : 'Habis'}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`w-2.5 h-2.5 shrink-0 rounded-full ${
                          product.is_active ? 'bg-green-500' : 'bg-gray-300'
                        }`}
                        title={product.is_active ? 'Aktif di etalase' : 'Disembunyikan'}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <AdminMessageModal
          store={messagingStore}
          sending={sendingMessage}
          onClose={() => setMessagingStore(null)}
          onSubmit={handleSendMessage}
        />
      </>
    );
  }

  // Store List View
  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
              Kelola Toko UMKM
            </h1>
            <p className="text-sm text-gray-500 mt-1 font-medium">
              Periksa katalog produk tiap toko, beri lencana verifikasi, kirim notifikasi, atau nonaktifkan toko.
            </p>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors shadow-sm self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" /> Ringkasan Platform
          </Link>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari nama toko, slug, atau nomor WA..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 outline-none focus:bg-white focus:border-primary-500 transition-colors font-medium"
            />
          </div>

          <div className="flex bg-gray-100 rounded-xl p-1 overflow-x-auto shrink-0">
            {(
              [
                { id: 'all', label: `Semua (${stores.length})` },
                { id: 'active', label: `Aktif (${activeCount})` },
                { id: 'inactive', label: `Off (${inactiveCount})` },
                { id: 'verified', label: `Verified (${verifiedCount})` },
              ] as const
            ).map((status) => (
              <button
                key={status.id}
                type="button"
                onClick={() => setFilterStatus(status.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                  filterStatus === status.id
                    ? 'bg-white text-primary-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>

        {/* Store Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredStores.map((store) => (
            <div
              key={store.id}
              className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-primary-100 transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start gap-3.5 mb-3">
                  <div className="w-12 h-12 shrink-0 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center font-extrabold text-lg text-primary-700 overflow-hidden">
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
                      <p className="font-bold text-gray-900 truncate">{store.store_name}</p>
                      {store.is_verified && (
                        <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                      )}
                    </div>
                    <code className="text-xs text-gray-500 font-mono">/{store.slug}</code>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      store.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        store.is_active ? 'bg-green-600' : 'bg-red-600'
                      }`}
                    />
                    {store.is_active ? 'Aktif' : 'Off'}
                  </span>
                </div>

                {store.store_description && (
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2 font-medium">
                    {store.store_description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 pt-3 border-t border-gray-100">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Package className="w-3.5 h-3.5 text-gray-400" />
                    <strong className="text-gray-800">{store.product_count || 0}</strong> produk
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <MessageCircle className="w-3.5 h-3.5 text-gray-400" />
                    <strong className="text-gray-800">{store.order_count || 0}</strong> order WA
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Phone className="w-3.5 h-3.5 text-gray-400" /> {store.whatsapp_number}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => viewStoreDetail(store)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" /> Detail
                </button>
                <button
                  type="button"
                  onClick={() => setMessagingStore(store)}
                  title="Kirim notifikasi ke toko"
                  className="p-2 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleImpersonate(store)}
                  title="Masuk ke dashboard toko"
                  className="p-2 rounded-xl text-xs font-bold bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleStoreActive(store.id, store.is_active)}
                  disabled={toggling === store.id}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-colors disabled:opacity-50 ${
                    store.is_active
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-green-50 text-green-700 hover:bg-green-100'
                  }`}
                >
                  {toggling === store.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : store.is_active ? (
                    'Off'
                  ) : (
                    'On'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deleteStore(store.id, store.store_name)}
                  disabled={deleting === store.id}
                  title="Hapus toko permanen"
                  className="p-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                >
                  {deleting === store.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredStores.length === 0 && (
          <div className="py-16 text-center bg-white border border-gray-100 rounded-2xl shadow-sm">
            <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-bold text-sm">
              {search || filterStatus !== 'all'
                ? 'Tidak ada toko yang cocok dengan pencarian atau filter.'
                : 'Belum ada toko terdaftar.'}
            </p>
          </div>
        )}
      </div>

      <AdminMessageModal
        store={messagingStore}
        sending={sendingMessage}
        onClose={() => setMessagingStore(null)}
        onSubmit={handleSendMessage}
      />
    </>
  );
}
