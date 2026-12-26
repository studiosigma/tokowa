"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Save, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import Link from 'next/link';

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const showToast = useFeedbackStore((state) => state.showToast);
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        }
      }

      const { data: { session } } = await supabase.auth.getSession();
      setHasSession(!!session);
      setSessionChecked(true);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        setHasSession(!!session);
        setSessionChecked(true);
      }
    });

    checkSession();

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      showToast("Kata sandi tidak cocok!", 'warning');
      return;
    }

    if (password.length < 6) {
      showToast("Kata sandi harus minimal 6 karakter.", 'warning');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      
      setSuccess(true);
      showToast("Kata sandi berhasil diperbarui.", 'success');
      
      // Auto redirect to login after a few seconds
      setTimeout(() => {
         router.push('/login');
      }, 3000);
      
    } catch (err: any) {
      showToast(err.message || "Gagal memperbarui kata sandi.", 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!sessionChecked) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-5">
          <Link href="/" className="w-16 h-16 bg-white p-2.5 rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <img src="/icons/icon-192.png" alt="TokoWA Logo" className="w-full h-full object-contain" />
          </Link>
        </div>
        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Kata Sandi Baru</h2>
        <p className="mt-2 text-sm text-gray-600">Amankan kembali akses ke toko Anda</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl sm:rounded-3xl sm:px-10 border border-gray-100 overflow-hidden">
          
          {!hasSession ? (
             <div className="text-center space-y-4">
               <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-8 h-8" />
               </div>
               <h3 className="text-lg font-bold text-gray-900">Akses Tidak Valid</h3>
               <p className="text-sm text-gray-600 font-medium leading-relaxed">
                  Link reset password tidak valid atau sudah kedaluwarsa. Silakan minta link baru.
               </p>
               <div className="pt-6">
                 <Link href="/forgot-password" className="text-sm text-primary-600 font-bold hover:underline">
                    Ke Halaman Lupa Sandi
                 </Link>
               </div>
            </div>
          ) : success ? (
            <div className="text-center space-y-4">
               <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8" />
               </div>
               <h3 className="text-lg font-bold text-gray-900">Kata Sandi Diperbarui!</h3>
               <p className="text-sm text-gray-600 font-medium leading-relaxed">
                  Akun Anda kini aman. Anda akan diarahkan ke halaman login dalam beberapa detik.
               </p>
               <div className="pt-6">
                 <Link href="/login" className="text-sm text-primary-600 font-bold hover:underline">
                    Login Sekarang
                 </Link>
               </div>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={handleUpdatePassword}>
              <div>
                <label className="block text-sm font-bold text-gray-700">Kata Sandi Baru</label>
                <div className="mt-2 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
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

              <div>
                <label className="block text-sm font-bold text-gray-700">Ulangi Kata Sandi Baru</label>
                <div className="mt-2 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Konfirmasi kata sandi"
                    className="pl-12 pr-12 block w-full sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border transition-colors outline-none font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !password || !confirmPassword}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 transition-all duration-300 disabled:opacity-75 disabled:cursor-not-allowed transform active:scale-95"
              >
                <Save className="w-4 h-4" />
                {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
