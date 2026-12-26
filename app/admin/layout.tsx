"use client";

import { useEffect, useState, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Shield, Store, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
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

  const { user, logout } = useAuthStore();
  const supabase = createClient();

  useEffect(() => {
    const checkAdmin = async () => {
      setChecking(true);

      if (isMockMode()) {
        // In mock mode, allow access for development
        setIsAdmin(true);
        setMounted(true);
        setChecking(false);
        return;
      }

      if (!isSupabaseConfigured()) {
        router.replace('/login');
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();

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
        // Not an admin — redirect to dashboard
        router.replace('/dashboard');
        return;
      }

      setIsAdmin(true);
      setMounted(true);
      setChecking(false);
    };

    checkAdmin();
  }, [router, supabase]);

  if (checking || !mounted) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-12 h-12 text-amber-400 animate-pulse mx-auto mb-4" />
          <p className="text-gray-400 font-bold">Memverifikasi akses admin...</p>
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
    { name: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Kelola Toko', href: '/admin/stores', icon: Store },
  ];

  return (
    <div className="min-h-screen bg-gray-950 flex font-sans">
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 bg-black/70 z-40 lg:hidden backdrop-blur-sm" onClick={() => setIsMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-gray-900 border-r border-gray-800 transform transition-transform duration-300 ease-in-out flex flex-col ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-20 flex items-center px-8 border-b border-gray-800 justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Shield className="w-5 h-5 text-gray-900" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-white block leading-tight">Super Admin</span>
              <span className="text-xs text-gray-500 font-medium">TokoWA Platform</span>
            </div>
          </div>
          <button className="lg:hidden text-gray-500 hover:text-gray-300 p-2 rounded-full" onClick={() => setIsMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-6 flex flex-col gap-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 font-bold text-sm ${isActive ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200 border border-transparent'}`}
                onClick={() => setIsMobileOpen(false)}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-amber-400' : 'text-gray-600'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-gray-800 space-y-3">
          <Link href="/dashboard" className="w-full flex items-center justify-center gap-2 bg-gray-800 text-gray-300 px-4 py-3 rounded-xl font-bold text-sm hover:bg-gray-700 transition-all border border-gray-700">
            <Store className="w-4 h-4" />
            Kembali ke Merchant
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-4 py-3 text-red-400 hover:bg-red-950/50 hover:text-red-300 rounded-xl transition-colors font-bold text-sm border border-transparent hover:border-red-900"
          >
            <LogOut className="w-5 h-5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Mobile header */}
        <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center px-4 lg:hidden">
          <button onClick={() => setIsMobileOpen(true)} className="p-2.5 text-gray-400 hover:bg-gray-800 rounded-xl transition-colors">
            <Menu className="w-6 h-6" />
          </button>
          <span className="ml-4 font-extrabold text-white tracking-tight">Admin Panel</span>
        </header>

        <div className="flex-1 p-4 sm:p-8 overflow-y-auto bg-gray-950">
          <div className="max-w-7xl mx-auto space-y-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
