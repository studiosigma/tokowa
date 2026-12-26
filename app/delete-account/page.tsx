"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import { useAuthStore } from '../../store/useAuthStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { isMockMode } from '../../lib/env';

export default function DeleteAccountPage() {
  const supabase = createClient();
  const { user, logout } = useAuthStore();
  const showToast = useFeedbackStore((state) => state.showToast);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleDeleteStoreAndSignOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (user.email && confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      showToast('Email konfirmasi tidak sesuai dengan akun yang sedang login.', 'warning');
      return;
    }

    setLoading(true);
    try {
      if (!isMockMode() && user.store_id) {
        const { error } = await supabase
          .from('stores')
          .delete()
          .eq('id', user.store_id);
        if (error) throw error;
      }

      await supabase.auth.signOut();
      localStorage.removeItem('merchant_token');
      logout();
      setDone(true);
      showToast('Data toko berhasil dihapus.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal menghapus data toko.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary-600 transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>

        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8 md:p-10 space-y-6">
          <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center">
            <Trash2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">Penghapusan Akun &amp; Data Toko</h1>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3 text-xs md:text-sm text-amber-800 font-medium">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Menghapus toko akan menghapus permanen katalog produk, kode promo, testimoni, serta riwayat log checkout yang terhubung dengan toko Anda.
            </p>
          </div>

          {done ? (
            <div className="p-6 bg-green-50 border border-green-200 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
              <h2 className="text-lg font-extrabold text-gray-900">Data Toko Dihapus &amp; Sesi Ditutup</h2>
              <p className="text-sm text-gray-600 font-medium">
                Seluruh data toko Anda telah dihapus. Untuk penghapusan permanen catatan autentikasi di level server apabila diperlukan, hubungi tim support admin melalui halaman komunitas.
              </p>
            </div>
          ) : user ? (
            <form onSubmit={handleDeleteStoreAndSignOut} className="space-y-4">
              <p className="text-sm text-gray-600 font-medium">
                Anda masuk sebagai <strong>{user.email}</strong>. Ketik ulang alamat email Anda di bawah ini untuk menghapus toko dan keluar dari akun.
              </p>
              <input
                type="email"
                required
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder={user.email || 'email@anda.com'}
                className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:border-red-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
              >
                {loading ? 'Menghapus Data...' : 'Hapus Toko &amp; Keluar Permanen'}
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-sm text-gray-600 font-medium">
              <p>
                Untuk menghapus toko dan data Anda secara mandiri, silakan masuk terlebih dahulu menggunakan akun yang ingin dihapus, lalu kembali ke halaman ini.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-6 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors"
              >
                Masuk ke Akun
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
