"use client";

import { useEffect, useState, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Shield, Store, LayoutDashboard, LogOut, Menu, X, Loader2, ArrowLeftRight } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import { useAuthStore } from '../../store/useAuthStore';
import { isMockMode, isSupabaseConfigured } from '../../lib/env';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const { user, login, logout } = useAuthStore();
  const supabase = createClient();

  useEffect(() => {
    const checkAdmin = async () => {
      setChecking(true);

      if (isMockMode()) {
        setIsAdmin(true);
        setMounted(true);
        setChecking(false);
        return;
      }

      if (!isSupabaseConfigured()) {
        router.replace('/login');
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/login');
        return;
      }

      // Check if user is in admin_users table
      const { data: adminRecord } = await supabase
        .from('admin_users')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!adminRecord) {
        router.replace('/dashboard');
        return;
      }

      // Sync auth store so impersonation and "Kembali ke Merchant" preserve admin identity
      if (!user || user.id !== session.user.id || !user.isAdmin) {
        const { data: ownStore } = await supabase
          .from('stores')
          .select('id')
          .eq('owner_id', session.user.id)
          .maybeSingle();

        login({
          id: session.user.id,
          email: session.user.email,
          is_setup_complete: true,
          isAdmin: true,
          store_id: ownStore?.id || user?.store_id,
        });
      }

      setIsAdmin(true);
      setMounted(true);
      setChecking(false);
    };

    checkAdmin();
  }, [router, supabase, user, login]);

  if (checking || !mounted) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
        <div className="bg-white border border-gray-100 rounded-3xl shadow-sm p-8 text-center max-w-xs w-full space-y-4">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-primary-100 bg-primary-50 mx-auto">
            <img src="/icons/icon-192.png" alt="TokoWA" className="w-full h-full object-cover" />
          </div>
          <Loader2 className="w-7 h-7 text-primary-600 animate-spin mx-auto" />
          <p className="text-sm text-gray-600 font-bold">Memverifikasi akses Super Admin...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) return null;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('merchant_token');
    logout();
    router.replace('/login');
  };

  const navItems = [
    { name: 'Ringkasan Platform', shortName: 'Ringkasan', href: '/admin', icon: LayoutDashboard },
    { name: 'Kelola Toko', shortName: 'Toko', href: '/admin/stores', icon: Store },
  ];

  const currentPageLabel =
    navItems.find((item) => item.href === pathname)?.name || 'Super Admin';

  return (
    <div className="min-h-screen bg-gray-100 flex font-sans">
      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-gray-900/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar matching TokoWA Merchant */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out flex flex-col shadow-2xl lg:shadow-none ${
          isMobileOpen ? 'translate-x-0 visible' : '-translate-x-full invisible lg:visible lg:translate-x-0'
        }`}
      >
        <div className="h-20 flex items-center px-6 border-b border-gray-100 justify-between">
          <Link href="/admin" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm border border-primary-100 bg-primary-50 flex items-center justify-center shrink-0">
              <img src="/icons/icon-192.png" alt="TokoWA Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-gray-900 block leading-none">TokoWA</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary-600 uppercase tracking-widest mt-1">
                <Shield className="w-3 h-3" /> Super Admin
              </span>
            </div>
          </Link>
          <button
            className="lg:hidden text-gray-400 hover:text-gray-600 bg-gray-50 p-2 rounded-full"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-5 flex flex-col gap-5 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-4 pb-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
              Pusat Kontrol
            </p>
            {navItems.map((item) => {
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
        </nav>

        <div className="p-4 border-t border-gray-100 space-y-2.5 bg-gray-50/70">
          {user?.email && (
            <div className="px-3 py-2 bg-white rounded-xl border border-gray-100">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Akun Admin</p>
              <p className="text-xs font-extrabold text-gray-700 truncate mt-0.5">{user.email}</p>
            </div>
          )}

          <Link
            href="/dashboard"
            className="w-full flex items-center justify-center gap-2 bg-white text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs shadow-sm hover:shadow transition-all border border-gray-200 hover:border-primary-300 hover:text-primary-700"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
            Buka Dashboard Toko
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-red-500 hover:bg-red-50 hover:text-red-700 rounded-xl transition-colors font-bold text-xs border border-transparent hover:border-red-100"
          >
            <LogOut className="w-4 h-4" />
            Keluar Akses
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
        {/* Mobile Header matching TokoWA Merchant */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:hidden shadow-sm z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-primary-100 shrink-0">
              <img src="/icons/icon-192.png" alt="TokoWA" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-gray-900 tracking-tight text-sm block truncate">
                {currentPageLabel}
              </span>
              <span className="text-[10px] font-bold text-primary-600 flex items-center gap-1">
                <Shield className="w-3 h-3" /> Super Admin TokoWA
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-xl transition-colors"
            aria-label="Buka menu navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 p-4 sm:p-8 pb-24 lg:pb-8 overflow-y-auto bg-gray-100">
          <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">{children}</div>
        </div>

        {/* Mobile Quick Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-lg border-t border-gray-200 px-2 py-1.5 shadow-[0_-8px_24px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-around max-w-md mx-auto">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 px-4 rounded-xl transition-colors ${
                    isActive ? 'text-primary-600' : 'text-gray-400 hover:text-gray-700'
                  }`}
                >
                  <div className={`p-1.5 rounded-xl transition-colors ${isActive ? 'bg-primary-50' : ''}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold tracking-tight">{tab.shortName}</span>
                </Link>
              );
            })}

            <Link
              href="/dashboard"
              className="flex flex-col items-center justify-center gap-1 py-1.5 px-4 rounded-xl text-gray-400 hover:text-gray-700 transition-colors"
            >
              <div className="p-1.5 rounded-xl">
                <ArrowLeftRight className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold tracking-tight">Merchant</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-1 py-1.5 px-4 rounded-xl text-gray-400 hover:text-gray-700 transition-colors"
            >
              <div className="p-1.5 rounded-xl">
                <Menu className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold tracking-tight">Menu</span>
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
}
