"use client";

import { useEffect, useState } from 'react';
import { Store, Package, Search, ToggleLeft, ToggleRight, ExternalLink, Loader2, Trash2, Eye, ArrowLeft, AlertTriangle, Phone, Calendar, FileText, ShoppingBag } from 'lucide-react';
import { createClient } from '../../../lib/supabase/client';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { isMockMode } from '../../../lib/env';
import Link from 'next/link';

interface StoreData {
  id: string;
  store_name: string;
  slug: string;
  whatsapp_number: string;
  store_description: string;
  logo_url: string;
  is_active: boolean;
  created_at: string;
  owner_id: string;
  product_count?: number;
}

interface ProductData {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  image_url: string;
  is_active: boolean;
}

export default function AdminStoresPage() {
  const supabase = createClient();
  const { showToast, askConfirm } = useFeedbackStore();
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState<StoreData[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<StoreData | null>(null);
  const [storeProducts, setStoreProducts] = useState<ProductData[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    setLoading(true);
    const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('mock-example');

    if (isMockMode) {
      setStores([
        { id: '1', store_name: 'Toko Sejahtera', slug: 'toko-sejahtera', whatsapp_number: '6281234567890', store_description: 'Toko sembako murah dan lengkap', logo_url: '', is_active: true, created_at: new Date().toISOString(), owner_id: 'u1', product_count: 24 },
        { id: '2', store_name: 'Fresh Mart', slug: 'fresh-mart', whatsapp_number: '6289876543210', store_description: 'Sayur dan buah segar setiap hari', logo_url: '', is_active: true, created_at: new Date(Date.now() - 86400000 * 3).toISOString(), owner_id: 'u2', product_count: 18 },
        { id: '3', store_name: 'Warung Barokah', slug: 'warung-barokah', whatsapp_number: '6285555123456', store_description: '', logo_url: '', is_active: false, created_at: new Date(Date.now() - 86400000 * 7).toISOString(), owner_id: 'u3', product_count: 5 },
        { id: '4', store_name: 'Super Indo Mini', slug: 'super-indo-mini', whatsapp_number: '6281111222333', store_description: 'Minimarket online terlengkap', logo_url: '', is_active: true, created_at: new Date(Date.now() - 86400000 * 14).toISOString(), owner_id: 'u4', product_count: 42 },
      ]);
      setAllProducts(Array(89).fill(null));
      setLoading(false);
      return;
    }

    const { data: storesData } = await supabase.from('stores').select('*').order('created_at', { ascending: false });
    const { data: productsData } = await supabase.from('products').select('id, store_id');

    const storesWithCounts = (storesData || []).map(store => ({
      ...store,
      product_count: (productsData || []).filter(p => p.store_id === store.id).length
    }));

    setStores(storesWithCounts);
    setAllProducts(productsData || []);
    setLoading(false);
  };

  const toggleStoreActive = async (storeId: string, currentStatus: boolean) => {
    setToggling(storeId);

    if (isMockMode()) {
      setStores(prev => prev.map(s => s.id === storeId ? { ...s, is_active: !currentStatus } : s));
      if (selectedStore?.id === storeId) setSelectedStore(prev => prev ? { ...prev, is_active: !currentStatus } : null);
      showToast(`Toko ${!currentStatus ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
      setToggling(null);
      return;
    }

    const { error } = await supabase.from('stores').update({ is_active: !currentStatus }).eq('id', storeId);
    if (!error) {
      setStores(prev => prev.map(s => s.id === storeId ? { ...s, is_active: !currentStatus } : s));
      if (selectedStore?.id === storeId) setSelectedStore(prev => prev ? { ...prev, is_active: !currentStatus } : null);
      showToast(`Toko ${!currentStatus ? 'diaktifkan' : 'dinonaktifkan'}.`, 'success');
    } else {
      showToast(`Gagal mengubah status toko: ${error.message}`, 'error');
    }
    setToggling(null);
  };

  const deleteStore = async (storeId: string, storeName: string) => {
    const confirmed = await askConfirm({
      title: `Hapus Permanen "${storeName}"?`,
      message: 'Semua produk, data, dan akses toko ini akan dihapus selamanya. Aksi ini tidak bisa dibatalkan.',
      confirmText: 'Hapus Permanen',
      variant: 'danger',
    });
    if (!confirmed) return;

    setDeleting(storeId);

    if (isMockMode()) {
      setStores(prev => prev.filter(s => s.id !== storeId));
      if (selectedStore?.id === storeId) setSelectedStore(null);
      showToast(`Toko "${storeName}" telah dihapus.`, 'info');
      setDeleting(null);
      return;
    }

    const { error } = await supabase.from('stores').delete().eq('id', storeId);
    if (!error) {
      setStores(prev => prev.filter(s => s.id !== storeId));
      if (selectedStore?.id === storeId) setSelectedStore(null);
      showToast(`Toko "${storeName}" telah dihapus.`, 'info');
    } else {
      showToast(`Gagal menghapus toko: ${error.message}`, 'error');
    }
    setDeleting(null);
  };

  const viewStoreDetail = async (store: StoreData) => {
    setSelectedStore(store);
    setLoadingProducts(true);

    const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('mock-example');

    if (isMockMode) {
      setStoreProducts([
        { id: 'p1', name: 'Beras Premium 5kg', price: 75000, stock: 50, category: 'Bahan Pokok', image_url: '', is_active: true },
        { id: 'p2', name: 'Minyak Goreng 2L', price: 32000, stock: 30, category: 'Bahan Pokok', image_url: '', is_active: true },
        { id: 'p3', name: 'Bayam Segar', price: 5000, stock: 0, category: 'Sayuran', image_url: '', is_active: false },
      ]);
      setLoadingProducts(false);
      return;
    }

    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', store.id)
      .order('created_at', { ascending: false });

    setStoreProducts(data || []);
    setLoadingProducts(false);
  };

  const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

  const filteredStores = stores.filter(s => {
    const matchSearch = s.store_name.toLowerCase().includes(search.toLowerCase()) ||
      s.slug.toLowerCase().includes(search.toLowerCase()) ||
      s.whatsapp_number.includes(search);
    const matchStatus = filterStatus === 'all' || (filterStatus === 'active' ? s.is_active : !s.is_active);
    return matchSearch && matchStatus;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40">
        <Loader2 className="w-12 h-12 text-amber-400 animate-spin mb-4" />
        <p className="text-gray-500 font-bold">Memuat data toko...</p>
      </div>
    );
  }

  // Store Detail View
  if (selectedStore) {
    return (
      <>
        <button onClick={() => setSelectedStore(null)} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors font-bold text-sm mb-6">
          <ArrowLeft className="w-4 h-4" /> Kembali ke daftar toko
        </button>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          {/* Store Header */}
          <div className="p-6 md:p-8 border-b border-gray-800">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <div className={`w-16 h-16 shrink-0 rounded-2xl flex items-center justify-center font-extrabold text-2xl ${selectedStore.is_active ? 'bg-blue-500/10 text-blue-400' : 'bg-gray-800 text-gray-600'}`}>
                {selectedStore.logo_url ? (
                  <img src={selectedStore.logo_url} className="w-full h-full rounded-2xl object-cover" alt="" />
                ) : (
                  selectedStore.store_name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl font-extrabold text-white">{selectedStore.store_name}</h2>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${selectedStore.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedStore.is_active ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
                    {selectedStore.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                {selectedStore.store_description && (
                  <p className="text-sm text-gray-500 mt-1">{selectedStore.store_description}</p>
                )}
              </div>
            </div>

            {/* Store Info Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-gray-800/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 text-xs font-bold mb-1">
                  <FileText className="w-3.5 h-3.5" /> Slug
                </div>
                <code className="text-sm text-gray-300 font-mono">/{selectedStore.slug}</code>
              </div>
              <div className="bg-gray-800/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 text-xs font-bold mb-1">
                  <Phone className="w-3.5 h-3.5" /> WhatsApp
                </div>
                <p className="text-sm text-gray-300 font-medium">{selectedStore.whatsapp_number}</p>
              </div>
              <div className="bg-gray-800/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 text-xs font-bold mb-1">
                  <ShoppingBag className="w-3.5 h-3.5" /> Produk
                </div>
                <p className="text-sm text-gray-300 font-bold">{selectedStore.product_count || 0} item</p>
              </div>
              <div className="bg-gray-800/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 text-xs font-bold mb-1">
                  <Calendar className="w-3.5 h-3.5" /> Terdaftar
                </div>
                <p className="text-sm text-gray-300">{new Date(selectedStore.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mt-6">
              <button
                onClick={() => toggleStoreActive(selectedStore.id, selectedStore.is_active)}
                disabled={toggling === selectedStore.id}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${selectedStore.is_active ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20'} disabled:opacity-50`}
              >
                {toggling === selectedStore.id ? <Loader2 className="w-4 h-4 animate-spin" /> : selectedStore.is_active ? <ToggleLeft className="w-4 h-4" /> : <ToggleRight className="w-4 h-4" />}
                {selectedStore.is_active ? 'Nonaktifkan Toko' : 'Aktifkan Toko'}
              </button>
              <Link
                href={`/${selectedStore.slug}`}
                target="_blank"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-gray-800 text-gray-300 hover:bg-gray-700 transition-all border border-gray-700"
              >
                <ExternalLink className="w-4 h-4" /> Lihat Toko Live
              </Link>
              <button
                onClick={() => deleteStore(selectedStore.id, selectedStore.store_name)}
                disabled={deleting === selectedStore.id}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-red-950/50 text-red-400 hover:bg-red-900/50 transition-all border border-red-900/50 disabled:opacity-50 ml-auto"
              >
                {deleting === selectedStore.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Hapus Toko
              </button>
            </div>
          </div>

          {/* Products List */}
          <div className="p-6 md:p-8">
            <h3 className="text-md font-extrabold text-white mb-4">Daftar Produk ({storeProducts.length})</h3>
            {loadingProducts ? (
              <div className="py-12 text-center">
                <Loader2 className="w-8 h-8 text-amber-400 animate-spin mx-auto mb-3" />
                <p className="text-gray-600 text-sm font-medium">Memuat produk...</p>
              </div>
            ) : storeProducts.length === 0 ? (
              <div className="py-12 text-center">
                <Package className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-600 text-sm font-bold">Toko ini belum memiliki produk.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {storeProducts.map(product => (
                  <div key={product.id} className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 flex items-center gap-3">
                    <div className="w-12 h-12 shrink-0 rounded-lg bg-gray-800 flex items-center justify-center overflow-hidden">
                      {product.image_url ? (
                        <img src={product.image_url} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <Package className="w-5 h-5 text-gray-600" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-200 truncate">{product.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-bold text-amber-400">{formatRupiah(product.price)}</span>
                        <span className="text-xs text-gray-600">•</span>
                        <span className={`text-xs font-medium ${product.stock > 0 ? 'text-gray-500' : 'text-red-400'}`}>
                          {product.stock > 0 ? `Stok: ${product.stock}` : 'Habis'}
                        </span>
                      </div>
                    </div>
                    <span className={`w-2 h-2 shrink-0 rounded-full ${product.is_active ? 'bg-emerald-400' : 'bg-gray-600'}`}></span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // Store List View
  return (
    <>
      <div className="mb-2">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Kelola Toko</h1>
        <p className="text-sm text-gray-500 mt-1">Lihat detail, aktifkan/nonaktifkan, atau hapus toko tenant.</p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
          <input
            type="text"
            placeholder="Cari nama toko, slug, atau nomor WA..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-900 border border-gray-800 rounded-xl text-sm text-white placeholder-gray-600 outline-none focus:border-amber-500/50 transition-colors font-medium"
          />
        </div>
        <div className="flex bg-gray-900 border border-gray-800 rounded-xl p-1 shrink-0">
          {(['all', 'active', 'inactive'] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filterStatus === status ? 'bg-amber-500/10 text-amber-400' : 'text-gray-500 hover:text-gray-300'}`}
            >
              {status === 'all' ? `Semua (${stores.length})` : status === 'active' ? `Aktif (${stores.filter(s => s.is_active).length})` : `Nonaktif (${stores.filter(s => !s.is_active).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Store Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredStores.map(store => (
          <div key={store.id} className="bg-gray-900 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-all group">
            <div className="flex items-start gap-4 mb-4">
              <div className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center font-extrabold text-lg ${store.is_active ? 'bg-blue-500/10 text-blue-400' : 'bg-gray-800 text-gray-600'}`}>
                {store.store_name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-white truncate">{store.store_name}</p>
                <code className="text-xs text-gray-600 font-mono">/{store.slug}</code>
              </div>
              <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${store.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${store.is_active ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
                {store.is_active ? 'Aktif' : 'Off'}
              </span>
            </div>

            {store.store_description && (
              <p className="text-xs text-gray-500 mb-4 line-clamp-2">{store.store_description}</p>
            )}

            <div className="flex items-center gap-4 text-xs text-gray-500 mb-4 pb-4 border-b border-gray-800">
              <span className="flex items-center gap-1"><Package className="w-3.5 h-3.5" /> <strong className="text-gray-400">{store.product_count || 0}</strong> produk</span>
              <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {store.whatsapp_number}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => viewStoreDetail(store)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-gray-800 text-gray-300 hover:bg-gray-700 transition-all"
              >
                <Eye className="w-3.5 h-3.5" /> Detail
              </button>
              <button
                onClick={() => toggleStoreActive(store.id, store.is_active)}
                disabled={toggling === store.id}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50 ${store.is_active ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'}`}
              >
                {toggling === store.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : store.is_active ? 'Off' : 'On'}
              </button>
              <button
                onClick={() => deleteStore(store.id, store.store_name)}
                disabled={deleting === store.id}
                className="px-3 py-2.5 rounded-xl text-xs font-bold bg-red-950/30 text-red-500 hover:bg-red-900/40 transition-all disabled:opacity-50"
              >
                {deleting === store.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredStores.length === 0 && (
        <div className="py-16 text-center bg-gray-900 border border-gray-800 rounded-2xl">
          <Store className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 font-bold">{search || filterStatus !== 'all' ? 'Tidak ada toko yang cocok.' : 'Belum ada toko terdaftar.'}</p>
        </div>
      )}
    </>
  );
}
