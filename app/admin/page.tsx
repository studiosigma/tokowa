"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Store, Package, Activity, TrendingUp, ToggleLeft, 
  ToggleRight, ExternalLink, Loader2, CheckCircle2
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import { createClient } from '../../lib/supabase/client';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { isMockMode } from '../../lib/env';
import Link from 'next/link';

interface StoreData {
  id: string;
  store_name: string;
  slug: string;
  whatsapp_number: string;
  store_description: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  owner_id: string;
  product_count?: number;
}

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

export default function AdminOverviewPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState<StoreData[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);
  
  // Announcements state
  const [announcement, setAnnouncement] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  // Messaging state
  const [messagingStore, setMessagingStore] = useState<StoreData | null>(null);
  const [messageTitle, setMessageTitle] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const { impersonate } = useAuthStore();
  const { updateSettings } = useSettingsStore();
  const showToast = useFeedbackStore((state) => state.showToast);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('mock-example');

    if (isMockMode) {
      // Extended Mock data for charts
      const mockStores = [
        { id: '1', store_name: 'Toko Sejahtera', slug: 'toko-sejahtera', whatsapp_number: '6281234567890', is_active: true, is_verified: true, created_at: new Date(Date.now() - 86400000 * 0.2).toISOString(), owner_id: 'u1' },
        { id: '2', store_name: 'Fresh Mart', slug: 'fresh-mart', whatsapp_number: '6289876543210', is_active: true, is_verified: false, created_at: new Date(Date.now() - 86400000 * 1.5).toISOString(), owner_id: 'u2' },
        { id: '3', store_name: 'Warung Barokah', slug: 'warung-barokah', whatsapp_number: '6285555123456', is_active: false, is_verified: false, created_at: new Date(Date.now() - 86400000 * 2.2).toISOString(), owner_id: 'u3' },
        { id: '4', store_name: 'Gadget Store', slug: 'gadget', whatsapp_number: '6281222333444', is_active: true, is_verified: true, created_at: new Date(Date.now() - 86400000 * 4.1).toISOString(), owner_id: 'u4' },
      ];

      const mockProducts = [
        { id: 'p1', store_id: '1', category: 'Sembako' },
        { id: 'p2', store_id: '1', category: 'Sembako' },
        { id: 'p3', store_id: '2', category: 'Fresh' },
        { id: 'p4', store_id: '2', category: 'Fresh' },
      ];

      setStores(mockStores.map(s => ({ ...s, store_description: '', product_count: mockProducts.filter(p => p.store_id === s.id).length } as StoreData)));
      setProducts(mockProducts);
      setLoading(false);
      return;
    }

    // Real data fetch
    const { data: storesData } = await supabase.from('stores').select('*').order('created_at', { ascending: false });
    const { data: productsData } = await supabase.from('products').select('id, store_id, category');

    const storesWithCounts = (storesData || []).map(store => ({
      ...store,
      product_count: (productsData || []).filter(p => p.store_id === store.id).length
    }));

    setStores(storesWithCounts);
    setProducts(productsData || []);
    setLoading(false);
  };

  const handleImpersonate = (store: StoreData) => {
    // 1. Update Auth Store
    impersonate({
      id: store.owner_id,
      email: `${store.slug}@tokowa.com`, // Virtual email for context
      is_setup_complete: true,
      isAdmin: false,
      store_id: store.id
    });

    // 2. Update Settings Store for immediate context
    updateSettings({
      storeName: store.store_name,
      storeSlug: store.slug,
      storeDescription: store.store_description || '',
      whatsappNumber: store.whatsapp_number,
      isActive: store.is_active,
      logoUrl: '', // Will be fetched by dashboard layout
    });

    localStorage.setItem('merchant_token', store.slug);
    
    // 3. Redirect to dashboard
    router.push('/dashboard');
  };

  const handleBroadcast = async () => {
    if (!announcement) return;
    setIsPublishing(true);
    
    if (isMockMode()) {
      showToast("Mock: Pengumuman berhasil diterbitkan!", 'success');
      setAnnouncement('');
      setIsPublishing(false);
      return;
    }

    const { error } = await supabase.from('announcements').insert([{ content: announcement }]);
    if (error) showToast(`Gagal: ${error.message}`, 'error');
    else {
       showToast("Pengumuman berhasil diterbitkan ke seluruh seller!", 'success');
       setAnnouncement('');
    }
    setIsPublishing(false);
  };

  const handleSendMessage = async () => {
    if (!messagingStore || !messageTitle || !messageContent) return;
    setIsSendingMessage(true);

    if (isMockMode()) {
      showToast("Mock: Pesan terkirim!", 'success');
      setMessagingStore(null);
      setMessageTitle('');
      setMessageContent('');
      setIsSendingMessage(false);
      return;
    }

    const { error } = await supabase.from('store_notifications').insert([{
      store_id: messagingStore.id,
      title: messageTitle,
      message: messageContent
    }]);

    if (error) {
      showToast(`Gagal mengirim pesan: ${error.message}`, 'error');
    } else {
      showToast("Pesan berhasil dikirim ke notifikasi toko!", 'success');
      setMessagingStore(null);
      setMessageTitle('');
      setMessageContent('');
    }
    setIsSendingMessage(false);
  };

  const toggleVerified = async (storeId: string, current: boolean) => {
    const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('mock-example');
    if (isMockMode) {
       setStores(prev => prev.map(s => s.id === storeId ? { ...s, is_verified: !current } : s));
       return;
    }
    await supabase.from('stores').update({ is_verified: !current }).eq('id', storeId);
    setStores(prev => prev.map(s => s.id === storeId ? { ...s, is_verified: !current } : s));
  };

  // Analytics Processing ... (keep same as previous implementation)
  const analytics = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });
    const growth = days.map(day => ({
      date: new Date(day).toLocaleDateString('id-ID', { weekday: 'short' }),
      count: stores.filter(s => s.created_at.startsWith(day)).length
    }));
    const catMap: Record<string, number> = {};
    products.forEach(p => {
      const cat = p.category || 'Lainnya';
      catMap[cat] = (catMap[cat] || 0) + 1;
    });
    const categories = Object.entries(catMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
    return { growth, categories };
  }, [stores, products]);

  const toggleStoreActive = async (storeId: string, currentStatus: boolean) => {
    setToggling(storeId);
    const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('mock-example');
    if (isMockMode) {
      setStores(prev => prev.map(s => s.id === storeId ? { ...s, is_active: !currentStatus } : s));
      setToggling(null);
      return;
    }
    const { error } = await supabase.from('stores').update({ is_active: !currentStatus }).eq('id', storeId);
    if (!error) setStores(prev => prev.map(s => s.id === storeId ? { ...s, is_active: !currentStatus } : s));
    setToggling(null);
  };

  const filteredStores = stores.filter(s =>
    s.store_name.toLowerCase().includes(search.toLowerCase()) ||
    s.slug.toLowerCase().includes(search.toLowerCase()) ||
    s.whatsapp_number.includes(search)
  );

  const stats = [
    { label: 'Total Toko', value: stores.length, icon: Store, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Toko Aktif', value: stores.filter(s => s.is_active).length, icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Total Produk', value: products.length, icon: Package, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Rata-rata Produk', value: stores.length > 0 ? (products.length / stores.length).toFixed(1) : '0', icon: TrendingUp, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-40">
      <Loader2 className="w-12 h-12 text-amber-400 animate-spin mb-4" />
      <p className="text-gray-500 font-bold">Menganalisis data platform...</p>
    </div>
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Advanced Management</h1>
          <p className="text-sm text-gray-500 mt-1">Kontrol penuh atas ekosistem SaaS TokoWA.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="bg-gray-900 border border-gray-800 rounded-3xl p-6 hover:border-gray-700 transition-all group">
            <div className={`w-12 h-12 ${stat.bg} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
            <p className="text-4xl font-extrabold text-white tracking-tight">{stat.value}</p>
            <p className="text-xs text-gray-500 font-bold mt-1 uppercase tracking-wider">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Broadcast & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Broadcast Form */}
        <div className="bg-gray-900 border border-gray-800 rounded-3xl p-6 lg:p-8">
           <div className="flex items-center gap-3 mb-6">
             <div className="p-2 bg-pink-500/10 rounded-lg"><Activity className="w-5 h-5 text-pink-400" /></div>
             <h2 className="font-extrabold text-white text-lg">Broadcast Global</h2>
           </div>
           <p className="text-xs text-gray-500 mb-4 font-medium">Kirim pengumuman ke seluruh seller dashboard dalam sekejap.</p>
           <textarea 
             value={announcement}
             onChange={(e) => setAnnouncement(e.target.value)}
             placeholder="Tulis pengumuman di sini..."
             className="w-full h-32 bg-gray-800 border border-gray-700 rounded-2xl p-4 text-sm text-white placeholder-gray-600 outline-none focus:border-pink-500/50 transition-all resize-none"
           />
           <button 
             onClick={handleBroadcast}
             disabled={isPublishing || !announcement}
             className="w-full mt-4 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-lg shadow-pink-600/20 transition-all flex items-center justify-center gap-2"
           >
             {isPublishing ? <Loader2 size={18} className="animate-spin" /> : 'Terbitkan Pengumuman'}
           </button>
        </div>

        {/* Growth Chart */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-3xl p-6 lg:p-8">
           <div className="flex items-center justify-between mb-8">
             <h2 className="font-extrabold text-white text-lg">Tenant Growth (7D)</h2>
             <span className="text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-lg">
               +{analytics.growth.reduce((sum, item) => sum + item.count, 0)} Toko Baru
             </span>
           </div>
           <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.growth}>
                  <XAxis dataKey="date" hide />
                  <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #1f2937' }} />
                  <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="#3b82f633" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>
      </div>

      {/* Store Management Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-3xl overflow-hidden">
        <div className="p-6 lg:p-8 border-b border-gray-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
           <h2 className="text-xl font-extrabold text-white">Kelola Tenant</h2>
           <input
             type="text"
             placeholder="Cari toko..."
             value={search}
             onChange={(e) => setSearch(e.target.value)}
             className="w-full sm:w-72 pl-4 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-sm text-white"
           />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-gray-800">
                <th className="px-8 py-4">Toko</th>
                <th className="px-8 py-4 text-center">Produk</th>
                <th className="px-8 py-4 text-center">Verified</th>
                <th className="px-8 py-4 text-center">Status</th>
                <th className="px-8 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              {filteredStores.map((store) => (
                <tr key={store.id} className="hover:bg-gray-800/30 transition-colors group">
                  <td className="px-8 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center font-bold text-gray-400 group-hover:text-primary-400 transition-colors">
                        {store.store_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                           <p className="font-bold text-white text-sm">{store.store_name}</p>
                           {store.is_verified && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 fill-blue-400/10" />}
                        </div>
                        <p className="text-xs text-gray-600">/{store.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-4 text-center font-bold text-gray-400 text-sm">{store.product_count}</td>
                  <td className="px-8 py-4 text-center">
                     <button 
                       onClick={() => toggleVerified(store.id, store.is_verified)}
                       className={`p-2 rounded-lg transition-colors ${store.is_verified ? 'text-blue-400 bg-blue-400/10' : 'text-gray-600 hover:bg-gray-800'}`}
                     >
                        <CheckCircle2 size={18} />
                     </button>
                  </td>
                  <td className="px-8 py-4 text-center">
                     <button onClick={() => toggleStoreActive(store.id, store.is_active)} className={store.is_active ? 'text-emerald-400' : 'text-red-400'}>
                        {store.is_active ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                     </button>
                  </td>
                  <td className="px-8 py-4">
                    <div className="flex items-center justify-end gap-3">
                      <button 
                        onClick={() => setMessagingStore(store)}
                        className="text-[10px] font-bold bg-gray-700 text-white px-3 py-1.5 rounded-lg hover:bg-gray-600 transition-all shadow-lg"
                      >
                        Pesan
                      </button>
                      <button 
                        onClick={() => handleImpersonate(store)}
                        className="text-[10px] font-bold bg-primary-600 text-white px-3 py-1.5 rounded-lg hover:bg-primary-700 transition-all shadow-lg shadow-primary-600/20"
                      >
                        Login As
                      </button>
                      <Link href={`/${store.slug}`} target="_blank" className="text-gray-600 hover:text-white transition-colors">
                        <ExternalLink size={16} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Messaging Modal */}
      {messagingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMessagingStore(null)} />
          <div className="relative bg-gray-900 border border-gray-800 rounded-3xl w-full max-w-lg p-6 lg:p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold text-white mb-2">Kirim Pesan</h3>
            <p className="text-sm text-gray-500 mb-6">Pesan ini akan muncul di lonceng notifikasi dashboard <strong className="text-white">{messagingStore.store_name}</strong>.</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Judul Pesan</label>
                <input 
                  type="text" 
                  value={messageTitle}
                  onChange={(e) => setMessageTitle(e.target.value)}
                  placeholder="Misal: Peringatan Gambar Rusak"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-sm text-white outline-none focus:border-primary-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Isi Pesan</label>
                <textarea 
                  value={messageContent}
                  onChange={(e) => setMessageContent(e.target.value)}
                  placeholder="Ketik detail pesan di sini..."
                  rows={5}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-sm text-white outline-none focus:border-primary-500 transition-all resize-none"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setMessagingStore(null)}
                  className="flex-1 bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 font-bold py-3 rounded-xl transition-all"
                >
                  Batal
                </button>
                <button 
                  onClick={handleSendMessage}
                  disabled={isSendingMessage || !messageTitle || !messageContent}
                  className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-primary-600/20 flex justify-center items-center gap-2"
                >
                  {isSendingMessage ? <Loader2 size={18} className="animate-spin" /> : 'Kirim Sekarang'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
