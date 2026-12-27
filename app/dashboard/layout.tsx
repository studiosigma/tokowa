"use client";

import { useEffect, useState, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Package, Settings, LogOut, Store, Menu, X, MessageSquare, Shield, Share2, MessageSquareQuote, Users, Copy, Check, Power } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { getSiteUrl, isMockMode, isSupabaseConfigured } from '../../lib/env';
import { normalizeOperatingHours } from '../../lib/operatingHours';
import NotificationBell from '../../components/NotificationBell';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [announcement, setAnnouncement] = useState<{ id: string; content: string } | null>(null);
  const [isBannerVisible, setIsBannerVisible] = useState(false);
  const [liveStoreSlug, setLiveStoreSlug] = useState<string>('demo-toko');
  const [copiedSidebarLink, setCopiedSidebarLink] = useState(false);
  const [togglingStore, setTogglingStore] = useState(false);

  const { user, logout, login, originalAdminUser, stopImpersonating } = useAuthStore();
  const { settings, updateSettings } = useSettingsStore();
  const setNotifications = useNotificationStore((state) => state.setNotifications);
  const showToast = useFeedbackStore((state) => state.showToast);
  const supabase = createClient();

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const checkSession = async () => {
      let currentAnn: { id: string; content: string } | null = null;

      if (!isMockMode()) {
        if (!isSupabaseConfigured()) {
          router.replace('/login');
          return;
        }

        // Hydrate auth store dari Supabase session bila localStorage kosong/kadaluarsa (kecuali saat impersonasi)
        if (!originalAdminUser) {
          const { data: { user: authUser } } = await supabase.auth.getUser();
          if (!authUser) {
            router.replace('/login');
            return;
          }

          if (!user || user.id !== authUser.id || !user.store_id) {
            const { data: store } = await supabase
              .from('stores')
              .select('id, slug')
              .eq('owner_id', authUser.id)
              .maybeSingle();

            const { data: adminRecord } = await supabase
              .from('admin_users')
              .select('id')
              .eq('user_id', authUser.id)
              .maybeSingle();

            const isAdminUser = !!adminRecord;
            if (!store && !isAdminUser) {
              login({
                id: authUser.id,
                email: authUser.email,
                is_setup_complete: false,
                isAdmin: false,
              });
              router.replace('/setup');
              return;
            }

            login({
              id: authUser.id,
              email: authUser.email,
              is_setup_complete: !!store || isAdminUser,
              isAdmin: isAdminUser,
              store_id: store?.id,
            });
          } else {
            const { data: adminRecord } = await supabase
              .from('admin_users')
              .select('id')
              .eq('user_id', authUser.id)
              .maybeSingle();

            const isAdminUser = !!adminRecord;
            if (isAdminUser !== Boolean(user.isAdmin)) {
              login({
                ...user,
                isAdmin: isAdminUser,
                is_setup_complete: Boolean(user.store_id) || isAdminUser,
              });
            }
          }
        }

        const { data: annData } = await supabase
          .from('announcements')
          .select('id, content')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (annData) currentAnn = annData;
      } else {
        currentAnn = { id: 'mock-1', content: "Selamat datang di TokoWA! Gunakan fitur baru kami untuk meningkatkan penjualan Anda." };
      }
      
      if (currentAnn) {
        // Cek apakah pengumuman ini sudah pernah ditutup sebelumnya
        const closedId = localStorage.getItem('closed_announcement_id');
        if (closedId !== currentAnn.id) {
          setAnnouncement(currentAnn);
          setIsBannerVisible(true);
        }
      }
      
      setMounted(true);
    };
    checkSession();
  }, []);

  // Fetch actual store data & notifications once for the active store_id
  useEffect(() => {
    const fetchStoreData = async () => {
      if (!user?.store_id || isMockMode()) return;

      const [{ data, error }, { data: notifData }] = await Promise.all([
        supabase.from('stores').select('*').eq('id', user.store_id).maybeSingle(),
        supabase
          .from('store_notifications')
          .select('*')
          .eq('store_id', user.store_id)
          .order('created_at', { ascending: false }),
      ]);

      if (data && !error) {
        setLiveStoreSlug(data.slug);

        // Sync with Settings Store
        updateSettings({
          storeName: data.store_name,
          storeSlug: data.slug,
          storeDescription: data.store_description || '',
          whatsappNumber: data.whatsapp_number,
          isActive: data.is_active !== false,
          isVerified: Boolean(data.is_verified),
          logoUrl: data.logo_url || '',
          themeColor: data.theme_color || '#22c55e',
          fontFamily: data.font_family || 'Inter',
          originProvinceId: data.origin_province_id,
          originCityId: data.origin_city_id,
          messageTemplate: data.message_template || settings.messageTemplate,
          announcementText: data.announcement_text || '',
          tableOrderingEnabled: Boolean(data.table_ordering_enabled),
          tableCount: Number(data.table_count || 10),
          storeCategory: data.store_category || 'Umum',
          areaLabel: data.area_label || '',
          isDiscoverable: Boolean(data.is_discoverable),
          latitude: typeof data.latitude === 'number' ? data.latitude : null,
          longitude: typeof data.longitude === 'number' ? data.longitude : null,
          operatingHours: normalizeOperatingHours(data.operating_hours),
        });
      }

      if (notifData) {
        setNotifications(notifData);
      }
    };
    fetchStoreData();
  }, [user?.store_id, supabase, setNotifications]);

  if (!mounted) return null;

  const handleDismissBanner = () => {
    if (announcement) {
      localStorage.setItem('closed_announcement_id', announcement.id);
      setIsBannerVisible(false);
    }
  };

  const handleReturnToAdmin = () => {
    stopImpersonating();
    router.push('/admin');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('merchant_token');
    logout();
    router.replace('/login');
  };

  const activeStoreSlug = isMockMode()
    ? (settings.storeSlug || 'demo-toko')
    : (settings.storeSlug || liveStoreSlug || 'demo-toko');

  const handleCopySidebarLink = () => {
    const storeUrl = `${getSiteUrl()}/${activeStoreSlug}`;
    navigator.clipboard.writeText(storeUrl);
    localStorage.setItem('tokowa-shared-link', '1');
    setCopiedSidebarLink(true);
    showToast('Link toko berhasil disalin!', 'success');
    setTimeout(() => setCopiedSidebarLink(false), 2000);
  };

  const handleQuickToggleStoreStatus = async () => {
    if (togglingStore) return;
    const nextActive = !settings.isActive;
    setTogglingStore(true);
    try {
      if (!isMockMode() && user?.store_id) {
        const { error } = await supabase
          .from('stores')
          .update({ is_active: nextActive })
          .eq('id', user.store_id);
        if (error) throw error;
      }
      updateSettings({ isActive: nextActive });
      showToast(
        nextActive ? 'Toko dibuka! Pembeli dapat checkout kembali.' : 'Toko diliburkan sementara.',
        'info'
      );
    } catch (err: any) {
      showToast(err.message || 'Gagal mengubah status toko.', 'error');
    } finally {
      setTogglingStore(false);
    }
  };

  const navGroups = [
    {
      label: 'Operasional',
      items: [
        { name: 'Ringkasan', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Produk Saya', href: '/dashboard/products', icon: Package },
        { name: 'Data Order (WA)', href: '/dashboard/orders', icon: MessageSquare },
      ],
    },
    {
      label: 'Promosi & Pembeli',
      items: [
        { name: 'Marketing & QR', href: '/dashboard/marketing', icon: Share2 },
        { name: 'Testimoni', href: '/dashboard/testimonials', icon: MessageSquareQuote },
      ],
    },
    {
      label: 'Toko & Bantuan',
      items: [
        { name: 'Pengaturan Toko', href: '/dashboard/settings', icon: Settings },
        { name: 'Komunitas', href: '/dashboard/community', icon: Users },
      ],
    },
  ];

  const navItems = navGroups.flatMap((group) => group.items);

  const mobileQuickTabs = [
    { name: 'Beranda', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Produk', href: '/dashboard/products', icon: Package },
    { name: 'Order', href: '/dashboard/orders', icon: MessageSquare },
    { name: 'Promo', href: '/dashboard/marketing', icon: Share2 },
  ];

  const isSecondaryRoute =
    pathname === '/dashboard/testimonials' ||
    pathname === '/dashboard/community' ||
    pathname === '/dashboard/settings';

  const currentPageLabel =
    navItems.find((item) => item.href === pathname)?.name || 'Dashboard';

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      {/* Impersonation Banner */}
      {originalAdminUser && (
        <div className="bg-amber-500 text-white px-4 py-2 flex items-center justify-between text-xs font-bold z-[100]">
           <div className="flex items-center gap-2">
             <Shield size={14} />
             <span>MODE IMPERSONASI: Anda sedang melihat dashboard sebagai {user?.email}</span>
           </div>
           <button 
             onClick={handleReturnToAdmin}
             className="bg-white text-amber-600 px-3 py-1 rounded-md hover:bg-amber-50 shadow-sm transition-all"
           >
             Kembali ke Admin
           </button>
        </div>
      )}

      {/* Global Broadcast Banner */}
      {isBannerVisible && announcement && (
        <div className="bg-primary-600 text-white px-4 py-2.5 text-center text-[11px] font-extrabold uppercase tracking-widest z-[90] shadow-md flex items-center justify-center gap-3 animate-in slide-in-from-top duration-500">
           <span className="bg-white/20 px-2 py-0.5 rounded text-[9px] hidden sm:block">INFO</span>
           <span className="flex-1 sm:flex-none">{announcement.content}</span>
           <button 
             onClick={handleDismissBanner}
             className="p-1 hover:bg-white/10 rounded-full transition-colors flex-shrink-0"
             aria-label="Tutup Pengumuman"
           >
             <X size={14} />
           </button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Mobile Sidebar Overlay */}
        {isMobileOpen && (
          <div className="fixed inset-0 bg-gray-900/60 z-40 lg:hidden backdrop-blur-sm transition-opacity" onClick={() => setIsMobileOpen(false)} />
        )}

        {/* Sidebar */}
        <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out flex flex-col shadow-2xl lg:shadow-none ${isMobileOpen ? 'translate-x-0 visible' : '-translate-x-full invisible lg:visible lg:translate-x-0'}`}>
          <div className="h-20 flex items-center px-6 border-b border-gray-100 justify-between">
            <Link href="/dashboard" className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm border border-primary-100 bg-primary-50 flex items-center justify-center shrink-0">
                 <img src="/icons/icon-192.png" alt="TokoWA Logo" className="w-full h-full object-cover" />
               </div>
               <div>
                 <span className="font-extrabold text-xl tracking-tight text-gray-900 block leading-none">TokoWA</span>
                 <span className="text-[10px] font-bold text-primary-600 uppercase tracking-widest">Merchant</span>
               </div>
            </Link>
            <div className="flex items-center gap-2">
              <div className="hidden lg:block">
                <NotificationBell />
              </div>
              <button className="lg:hidden text-gray-400 hover:text-gray-600 bg-gray-50 p-2 rounded-full" onClick={() => setIsMobileOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <nav className="flex-1 px-4 py-5 flex flex-col gap-5 overflow-y-auto">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-4 pb-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 font-bold text-sm ${
                        isActive
                          ? 'bg-primary-50 text-primary-700 shadow-sm border border-primary-100/60'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-transparent'
                      }`}
                      onClick={() => setIsMobileOpen(false)}
                    >
                      <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
            
            {/* Admin Switcher for Superusers */}
            {user?.isAdmin && (
              <Link 
                href="/admin"
                className="mt-2 flex items-center gap-3.5 px-4 py-3 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-all duration-200 font-bold text-sm shadow-sm"
                onClick={() => setIsMobileOpen(false)}
              >
                <Shield className="w-5 h-5 text-amber-600 shrink-0" />
                Admin Superuser
              </Link>
            )}
          </nav>

          <div className="p-4 border-t border-gray-100 space-y-2.5 bg-gray-50/70">
            <div className="flex items-center justify-between px-3 py-2.5 bg-white rounded-xl border border-gray-100 text-xs font-bold gap-2">
              <span className="text-gray-700 truncate">{settings.storeName}</span>
              <button
                type="button"
                onClick={handleQuickToggleStoreStatus}
                disabled={togglingStore}
                title={settings.isActive ? 'Klik untuk meliburkan toko' : 'Klik untuk membuka toko'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 transition-all active:scale-95 disabled:opacity-60 ${
                  settings.isActive
                    ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                    : 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
                }`}
              >
                <Power className="w-3 h-3" />
                {settings.isActive ? 'Buka' : 'Libur'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/${activeStoreSlug}`}
                target="_blank"
                className="flex items-center justify-center gap-1.5 bg-white text-gray-700 px-3 py-2.5 rounded-xl font-bold text-xs shadow-sm hover:shadow transition-all border border-gray-200 hover:border-primary-300 hover:text-primary-700 whitespace-nowrap"
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                Tinjau Toko
              </Link>
              <button
                type="button"
                onClick={handleCopySidebarLink}
                className="flex items-center justify-center gap-1.5 bg-white text-gray-700 px-3 py-2.5 rounded-xl font-bold text-xs shadow-sm hover:shadow transition-all border border-gray-200 hover:border-primary-300 hover:text-primary-700 whitespace-nowrap"
              >
                {copiedSidebarLink ? (
                  <Check className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                {copiedSidebarLink ? 'Tersalin' : 'Salin Link'}
              </button>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-red-500 hover:bg-red-50 hover:text-red-700 rounded-xl transition-colors font-bold text-xs border border-transparent hover:border-red-100"
            >
              <LogOut className="w-4 h-4" />
              Keluar Akses
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
          {/* Mobile Header */}
          <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:hidden shadow-sm z-30 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl overflow-hidden border border-primary-100 shrink-0">
                <img src="/icons/icon-192.png" alt="TokoWA" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <span className="font-extrabold text-gray-900 tracking-tight text-sm block truncate">
                  {currentPageLabel}
                </span>
                <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${settings.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                  {settings.storeName} • {settings.isActive ? 'Buka' : 'Libur'}
                </span>
              </div>
            </div>
            <NotificationBell />
          </header>

          {/* Dynamic Page Content */}
          <div className="flex-1 p-4 sm:p-8 pb-24 lg:pb-8 overflow-y-auto bg-gray-100">
            <div className="max-w-6xl mx-auto space-y-8">
              {children}
            </div>
          </div>

          {/* Mobile Merchant Bottom Navigation */}
          <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-lg border-t border-gray-200 px-2 py-1.5 shadow-[0_-8px_24px_rgba(0,0,0,0.06)]">
            <div className="flex items-center justify-around max-w-md mx-auto">
              {mobileQuickTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = pathname === tab.href;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-colors ${
                      isActive ? 'text-primary-600' : 'text-gray-400 hover:text-gray-700'
                    }`}
                  >
                    <div className={`p-1.5 rounded-xl transition-colors ${isActive ? 'bg-primary-50' : ''}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-extrabold tracking-tight">{tab.name}</span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setIsMobileOpen(true)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-colors ${
                  isSecondaryRoute ? 'text-primary-600' : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                <div className={`p-1.5 rounded-xl transition-colors ${isSecondaryRoute ? 'bg-primary-50' : ''}`}>
                  <Menu className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-extrabold tracking-tight">Menu</span>
              </button>
            </div>
          </nav>
        </main>
      </div>
    </div>
  );
}

