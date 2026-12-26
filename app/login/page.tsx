"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Phone, Lock, CheckCircle2, Eye, EyeOff, ArrowLeft, MessageCircle } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import { useAuthStore } from '../../store/useAuthStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { isMockMode, isSupabaseConfigured, normalizeWhatsAppNumber } from '../../lib/env';
import PWAInstallGuide from '../../components/PWAInstallGuide';

export default function AuthPage() {
  const router = useRouter();
  const supabase = createClient();
  const { login } = useAuthStore();
  const showToast = useFeedbackStore((state) => state.showToast);

  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [signupNotice, setSignupNotice] = useState('');

  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const normalizedPreviewWA = normalizeWhatsAppNumber(whatsappNumber);

  const processAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSignupNotice('');

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedWA = normalizeWhatsAppNumber(whatsappNumber);

    if (!isLogin && normalizedWA.length < 9) {
      showToast('Masukkan nomor WhatsApp yang valid (minimal 9 digit, contoh: 081234567890).', 'warning');
      setLoading(false);
      return;
    }

    try {
      if (isMockMode()) {
        if (!isLogin && normalizedWA) {
          localStorage.setItem('tokowa-pending-wa', normalizedWA);
        }
        login({
          id: 'mock-user-id-' + Math.random().toString(36).slice(2, 11),
          email: normalizedEmail,
          phone: normalizedWA || undefined,
          is_setup_complete: false,
          isAdmin: false,
        });
        router.push('/setup');
        router.refresh();
        return;
      }

      if (!isSupabaseConfigured()) {
        throw new Error('Konfigurasi Supabase belum diatur di server.');
      }

      if (isLogin) {
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;

        if (authData.user) {
          const { data: store } = await supabase
            .from('stores')
            .select('id, slug')
            .eq('owner_id', authData.user.id)
            .maybeSingle();

          const { data: adminRecord } = await supabase
            .from('admin_users')
            .select('id')
            .eq('user_id', authData.user.id)
            .maybeSingle();

          const isAdmin = !!adminRecord;

          login({
            id: authData.user.id,
            email: authData.user.email,
            phone: authData.user.user_metadata?.whatsapp_number,
            is_setup_complete: !!store || isAdmin,
            isAdmin,
            store_id: store?.id,
          });

          if (store) localStorage.setItem('merchant_token', store.slug);

          if (isAdmin) {
            router.push('/admin');
          } else {
            router.push(store ? '/dashboard' : '/setup');
          }
        }
      } else {
        const redirectOrigin =
          typeof window !== 'undefined' ? window.location.origin : '';

        const { data: authData, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: redirectOrigin
              ? `${redirectOrigin}/auth/callback?next=/setup`
              : undefined,
            data: {
              whatsapp_number: normalizedWA,
            },
          },
        });
        if (error) throw error;

        if (normalizedWA) {
          localStorage.setItem('tokowa-pending-wa', normalizedWA);
        }

        if (authData.session && authData.user) {
          login({
            id: authData.user.id,
            email: authData.user.email,
            phone: normalizedWA,
            is_setup_complete: false,
            isAdmin: false,
          });
          router.push('/setup');
        } else {
          setSignupNotice(
            `Pendaftaran berhasil! Silakan buka email ${normalizedEmail} untuk mengonfirmasi akun Anda sebelum masuk ke dashboard.`
          );
          setIsLogin(true);
        }
      }

      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Gagal autentikasi.', 'error', 'Gagal Autentikasi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-5">
          <Link href="/" className="w-20 h-20 bg-white p-3 rounded-3xl shadow-xl border border-gray-100 overflow-hidden hover:scale-105 transition-transform">
            <img src="/icons/icon-512.png" alt="TokoWA Logo" className="w-full h-full object-contain" />
          </Link>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 font-bold text-xs mb-3 border border-green-200">
          <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
          Gratis 0% Komisi • Checkout ke WhatsApp
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">Kembangkan Toko Anda</h2>
        <p className="mt-2 text-sm text-gray-600">
          {isLogin ? 'Masuk ke akun merchant TokoWA Anda' : 'Daftar gratis dan mulai jualan via WhatsApp'}
        </p>
      </div>

      <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 sm:py-8 px-5 sm:px-10 shadow-xl rounded-3xl border border-gray-100 overflow-hidden">
          <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setIsLogin(true);
                setSignupNotice('');
              }}
              className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${isLogin ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLogin(false);
                setSignupNotice('');
              }}
              className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${!isLogin ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Daftar Akun
            </button>
          </div>

          {signupNotice && (
            <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-xs font-bold flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <span>{signupNotice}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={processAuth}>
            <div>
              <label className="block text-sm font-bold text-gray-700">Alamat Email</label>
              <div className="mt-2 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="anda@email.com"
                  className="pl-12 block w-full sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border transition-colors outline-none font-medium"
                />
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-bold text-gray-700">
                  Nomor WhatsApp Aktif <span className="text-red-500">*</span>
                </label>
                <div className="mt-2 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value.replace(/[^0-9+]/g, ''))}
                    placeholder="081234567890 atau 62812..."
                    className="pl-12 block w-full sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border transition-colors outline-none font-medium"
                  />
                </div>
                <p className="text-[11px] text-gray-500 mt-1.5 font-medium flex items-center justify-between gap-2 flex-wrap">
                  <span>Wajib diisi sebagai nomor WhatsApp tujuan pesanan toko Anda.</span>
                  {normalizedPreviewWA.length >= 9 && (
                    <span className="text-primary-700 bg-primary-50 px-2 py-0.5 rounded-md font-bold">
                      +{normalizedPreviewWA}
                    </span>
                  )}
                </p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-gray-700">Kata Sandi (Password)</label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => router.push('/forgot-password')}
                    className="text-xs font-bold text-primary-600 hover:underline"
                  >
                    Lupa Password?
                  </button>
                )}
              </div>
              <div className="mt-2 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="pl-12 pr-12 block w-full sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border transition-colors outline-none font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl shadow-md shadow-primary-500/20 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 transition-all duration-300 disabled:opacity-75 disabled:cursor-not-allowed transform active:scale-95"
            >
              {loading ? 'Mengotentikasi...' : isLogin ? 'Masuk ke Dasbor' : 'Daftar Toko Gratis'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-100 text-center">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-primary-600 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Beranda TokoWA
            </Link>
          </div>
        </div>
      </div>
      <PWAInstallGuide />
    </div>
  );
}
