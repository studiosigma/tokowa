"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Link as LinkIcon, CheckCircle2, Phone, ArrowRight, Store, UtensilsCrossed, ShoppingBag } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { createClient } from '../../lib/supabase/client';
import { isMockMode, isReservedStoreSlug, isSupabaseConfigured, normalizeWhatsAppNumber, STORE_CATEGORIES } from '../../lib/env';
import { DEFAULT_OPERATING_HOURS } from '../../lib/operatingHours';

export default function SetupWizard() {
  const router = useRouter();
  const { user, login, completeSetup } = useAuthStore();
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const showToast = useFeedbackStore((state) => state.showToast);
  const [mounted, setMounted] = useState(false);

  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [storeCategory, setStoreCategory] = useState<string>('Kuliner & Minuman');
  const [tableOrderingEnabled, setTableOrderingEnabled] = useState(false);
  const [tableCount, setTableCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    const verifyAccess = async () => {
      const savedPendingWA = localStorage.getItem('tokowa-pending-wa') || '';

      if (!isMockMode()) {
        if (!isSupabaseConfigured()) {
          router.replace('/login');
          return;
        }

        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
          router.replace('/login');
          return;
        }

        const metaWA = authUser.user_metadata?.whatsapp_number || '';
        if (metaWA || savedPendingWA) {
          setWhatsappNumber((prev) => prev || metaWA || savedPendingWA);
        }

        if (!user || user.id !== authUser.id) {
          const { data: existingStore } = await supabase
            .from('stores')
            .select('id')
            .eq('owner_id', authUser.id)
            .maybeSingle();

          const { data: adminRecord } = await supabase
            .from('admin_users')
            .select('id')
            .eq('user_id', authUser.id)
            .maybeSingle();

          const isAdminUser = !!adminRecord;
          login({
            id: authUser.id,
            email: authUser.email,
            phone: metaWA || savedPendingWA || undefined,
            is_setup_complete: !!existingStore || isAdminUser,
            isAdmin: isAdminUser,
            store_id: existingStore?.id,
          });

          if (existingStore || isAdminUser) {
            router.replace(isAdminUser ? '/admin' : '/dashboard');
            return;
          }
        }
      } else {
        if (!user) {
          router.replace('/login');
          return;
        }
        const mockWA = user.phone || savedPendingWA;
        if (mockWA) {
          setWhatsappNumber((prev) => prev || mockWA);
        }
      }

      if (user?.is_setup_complete) {
        router.replace(user.isAdmin ? '/admin' : '/dashboard');
        return;
      }

      setMounted(true);
    };

    verifyAccess();
  }, [user, router, supabase, login]);

  if (!mounted || user?.is_setup_complete) return null;

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setStoreName(name);
    if (!isSlugEdited) {
      setStoreSlug(generateSlug(name));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setStoreSlug(raw);
    setIsSlugEdited(raw.length > 0);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const normalizedWA = normalizeWhatsAppNumber(whatsappNumber);
    if (normalizedWA.length < 9) {
      showToast('Masukkan nomor WhatsApp yang valid (minimal 9 digit).', 'warning');
      return;
    }

    const sanitizedSlug = storeSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '');

    if (!sanitizedSlug) {
      showToast('URL identitas toko tidak valid.', 'warning');
      return;
    }
    if (isReservedStoreSlug(sanitizedSlug)) {
      showToast(`URL "${sanitizedSlug}" dicadangkan sistem TokoWA. Silakan pilih URL lain.`, 'warning');
      return;
    }

    setLoading(true);
    try {
      let finalSlug = sanitizedSlug;
      const safeTableCount = Math.min(200, Math.max(1, Number(tableCount) || 10));

      if (!isMockMode()) {
        // 1. Simpan profil email pemulihan dari email login asli
        const { error: profileError } = await supabase.from('profiles').upsert([
          {
            id: user.id,
            email_recovery: user.email || '',
          },
        ]);
        if (profileError) {
          console.warn('Gagal membuat profil:', profileError.message);
        }

        // 2. Buat toko baru lengkap dengan kategori usaha & mode order meja
        const { data, error } = await supabase
          .from('stores')
          .insert([
            {
              owner_id: user.id,
              store_name: storeName.trim(),
              slug: sanitizedSlug,
              whatsapp_number: normalizedWA,
              is_active: true,
              store_category: storeCategory || 'Umum',
              table_ordering_enabled: Boolean(tableOrderingEnabled),
              table_count: safeTableCount,
              operating_hours: DEFAULT_OPERATING_HOURS,
            },
          ])
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            throw new Error('URL toko sudah dipakai toko lain. Silakan pilih URL slug yang berbeda.');
          }
          throw error;
        }

        finalSlug = data?.slug || sanitizedSlug;
        completeSetup(data?.id);
      } else {
        completeSetup();
      }

      updateSettings({
        storeName: storeName.trim(),
        storeSlug: finalSlug,
        whatsappNumber: normalizedWA,
        storeCategory: storeCategory || 'Umum',
        tableOrderingEnabled: Boolean(tableOrderingEnabled),
        tableCount: safeTableCount,
        operatingHours: DEFAULT_OPERATING_HOURS,
      });

      localStorage.removeItem('tokowa-pending-wa');
      localStorage.setItem('merchant_token', finalSlug);
      showToast('Toko Anda berhasil dibuat!', 'success');
      router.push('/dashboard');
    } catch (err: any) {
      showToast(err.message || 'Gagal menyimpan toko.', 'error', 'Gagal Membuat Toko');
    } finally {
      setLoading(false);
    }
  };

  const normalizedPreviewWA = normalizeWhatsAppNumber(whatsappNumber);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl flex flex-col items-center">
        <ul className="flex items-center gap-3 sm:gap-4 mb-8 w-full justify-center text-xs sm:text-sm">
          <li className="flex items-center gap-2 text-primary-600 font-bold">
            <CheckCircle2 className="w-5 h-5" /> Daftar Akun
          </li>
          <li className="h-0.5 w-10 sm:w-12 bg-primary-200 rounded"></li>
          <li className="flex items-center gap-2 text-primary-600 font-bold">
            <span className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs">2</span>{' '}
            Inisialisasi Toko
          </li>
        </ul>

        <div className="text-center mb-6 sm:mb-8">
          <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-3xl bg-white border border-gray-100 p-3 mb-5 shadow-xl">
            <img src="/icons/icon-192.png" alt="TokoWA" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">Selamat Datang di TokoWA!</h2>
          <p className="mt-2.5 text-sm sm:text-base text-gray-600 max-w-md mx-auto">
            Satu langkah lagi untuk membuka katalog digital yang langsung terhubung ke WhatsApp Anda.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-5 sm:p-8 w-full">
          <form className="space-y-6" onSubmit={handleComplete}>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-extrabold text-gray-900 mb-2">Nama Toko Anda</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={handleNameChange}
                  placeholder="Misal: Warung Mbah Uti atau Kopi Senja"
                  className="block w-full border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 p-3.5 sm:p-4 bg-gray-50 border text-base sm:text-lg font-bold outline-none transition-colors"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Link Publik Etalase Toko</label>
                <div className="flex items-stretch rounded-xl overflow-hidden shadow-sm border border-gray-200 bg-white focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500 transition-all">
                  <span className="inline-flex items-center px-3 sm:px-4 bg-gray-100 border-r border-gray-200 text-gray-500 font-bold text-xs sm:text-sm shrink-0">
                    TokoWA.com/
                  </span>
                  <input
                    type="text"
                    required
                    value={storeSlug}
                    onChange={handleSlugChange}
                    placeholder="nama-toko-anda"
                    className="flex-1 min-w-0 p-3 sm:p-3.5 text-sm sm:text-base font-bold text-primary-600 bg-white outline-none"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2.5 font-medium flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-primary-500 shrink-0" /> Link ini dapat diubah kembali kapan saja di menu Pengaturan Toko.
                </p>
              </div>

              <div>
                <label className="block text-sm font-extrabold text-gray-900 mb-2">Nomor WhatsApp Admin Toko</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-primary-600" />
                  </div>
                  <input
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value.replace(/[^0-9+]/g, ''))}
                    placeholder="Contoh: 081234567890"
                    className="pl-12 block w-full border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 p-3.5 sm:p-4 bg-gray-50 border text-base sm:text-lg font-bold outline-none transition-colors"
                  />
                </div>
                <div className="text-xs text-gray-500 mt-2 font-medium flex items-center justify-between gap-2 flex-wrap">
                  <span>Pesanan pembeli akan dikirim langsung ke nomor WhatsApp ini.</span>
                  {normalizedPreviewWA.length >= 9 && (
                    <span className="text-primary-700 bg-primary-50 px-2 py-0.5 rounded-md font-bold">
                      wa.me/{normalizedPreviewWA}
                    </span>
                  )}
                </div>
              </div>

              {/* Kategori Usaha */}
              <div>
                <label className="flex items-center gap-2 text-sm font-extrabold text-gray-900 mb-2">
                  <Store className="w-4 h-4 text-primary-600" />
                  Kategori Usaha
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
                  {STORE_CATEGORIES.map((cat) => {
                    const selected = storeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setStoreCategory(cat)}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-primary-50 border-primary-500 text-primary-800 ring-1 ring-primary-500 shadow-xs'
                            : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-white'
                        }`}
                      >
                        <span className="truncate">{cat}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-primary-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-500 mt-2 font-medium">
                  Membantu pembeli menemukan toko Anda di halaman Explore UMKM Terdekat.
                </p>
              </div>

              {/* Mode Order Meja QR */}
              <div>
                <label className="flex items-center gap-2 text-sm font-extrabold text-gray-900 mb-2">
                  <UtensilsCrossed className="w-4 h-4 text-primary-600" />
                  Pakai Order Meja QR?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTableOrderingEnabled(false)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      !tableOrderingEnabled
                        ? 'bg-primary-50 border-primary-500 ring-1 ring-primary-500 shadow-xs'
                        : 'bg-gray-50 border-gray-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-gray-900">
                        <ShoppingBag className="w-3.5 h-3.5 text-primary-600" />
                        Toko Online Standar
                      </span>
                      {!tableOrderingEnabled && <CheckCircle2 className="w-4 h-4 text-primary-600" />}
                    </div>
                    <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                      Checkout WhatsApp untuk jualan online, kirim kurir, atau ambil di toko.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTableOrderingEnabled(true)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      tableOrderingEnabled
                        ? 'bg-primary-50 border-primary-500 ring-1 ring-primary-500 shadow-xs'
                        : 'bg-gray-50 border-gray-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-gray-900">
                        <UtensilsCrossed className="w-3.5 h-3.5 text-primary-600" />
                        Ya, Pakai Order Meja QR
                      </span>
                      {tableOrderingEnabled && <CheckCircle2 className="w-4 h-4 text-primary-600" />}
                    </div>
                    <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                      Cocok untuk kafe/kedai: pelanggan scan QR di meja dan pesan langsung.
                    </p>
                  </button>
                </div>

                {tableOrderingEnabled && (
                  <div className="mt-3 p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-extrabold text-emerald-950">Jumlah Meja Tersedia</p>
                      <p className="text-[11px] text-emerald-800 font-medium">
                        QR siap cetak untuk setiap meja langsung tersedia di menu Marketing.
                      </p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={tableCount}
                      onChange={(e) =>
                        setTableCount(Math.min(200, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="w-28 px-3 py-2 bg-white border border-emerald-300 rounded-xl text-sm font-extrabold text-gray-900 text-center outline-none focus:border-primary-500"
                    />
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={!storeName.trim() || !storeSlug.trim() || !whatsappNumber.trim() || loading}
              className="w-full flex items-center justify-center gap-2 py-4 px-4 rounded-xl shadow-lg shadow-primary-500/25 text-base font-extrabold text-white bg-primary-600 hover:bg-primary-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98]"
            >
              {loading ? 'Menyiapkan Toko...' : 'Buka Toko Sekarang'}
              {!loading && <ArrowRight className="w-5 h-5" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
