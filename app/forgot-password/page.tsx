"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, ArrowLeft, Send } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { getSiteUrl } from '../../lib/env';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const showToast = useFeedbackStore((state) => state.showToast);
  
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const processReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const baseUrl = getSiteUrl();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
      });

      if (error) throw error;
      
      setSuccess(true);
    } catch (err: any) {
      showToast(err.message || 'Gagal mengirim link reset password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-5">
          <Link href="/" className="w-16 h-16 bg-white p-2.5 rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <img src="/icons/icon-192.png" alt="TokoWA Logo" className="w-full h-full object-contain" />
          </Link>
        </div>
        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Lupa Kata Sandi?</h2>
        <p className="mt-2 text-sm text-gray-600">Masukkan email pemulihan yang Anda daftarkan</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl sm:rounded-3xl sm:px-10 border border-gray-100 overflow-hidden">
          
          {success ? (
            <div className="text-center space-y-4">
               <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Send className="w-8 h-8" />
               </div>
               <h3 className="text-lg font-bold text-gray-900">Link Terkirim!</h3>
               <p className="text-sm text-gray-600 font-medium leading-relaxed">
                  Silakan periksa kotak masuk (atau folder spam) di email <strong>{email}</strong> untuk mengatur ulang kata sandi Anda.
               </p>
               <div className="pt-6">
                 <Link href="/login" className="text-sm text-primary-600 font-bold hover:underline">
                    Kembali ke Halaman Login
                 </Link>
               </div>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={processReset}>
              <div>
                <label className="block text-sm font-bold text-gray-700">Email Akun Terdaftar</label>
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

              <button
                type="submit"
                disabled={loading || !email}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 transition-all duration-300 disabled:opacity-75 disabled:cursor-not-allowed transform active:scale-95"
              >
                {loading ? 'Mengirim...' : 'Kirim Link Reset'}
              </button>
              
              <div className="text-center mt-4">
                <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-gray-500 font-bold hover:text-gray-900 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Kembali ke Login
                </Link>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
