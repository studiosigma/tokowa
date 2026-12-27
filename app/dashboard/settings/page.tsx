"use client";

import { Save, Link as LinkIcon, Image as ImageIcon, Phone, MessageSquareQuote, FileUp, Loader2, Palette, Type, Truck, Power, Store, RotateCcw, Check, Eye, UtensilsCrossed, QrCode, MapPin, Compass, ExternalLink, ShieldCheck, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSettingsStore, DEFAULT_TEMPLATE } from '../../../store/useSettingsStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { createClient } from '../../../lib/supabase/client';
import { getSiteUrl, isMockMode, isReservedStoreSlug, normalizeWhatsAppNumber, STORE_CATEGORIES } from '../../../lib/env';
import {
  DEFAULT_OPERATING_HOURS,
  OPERATING_HOURS_PRESETS,
  normalizeOperatingHours,
} from '../../../lib/operatingHours';
import { sanitizeFontFamily, sanitizeHexColor } from '../../../lib/theme';
import { compressImageFile, sanitizeStorageFileName } from '../../../lib/imageCompression';

const THEME_PRESETS = [
  { name: 'TokoWA Hijau', hex: '#22c55e' },
  { name: 'Emerald Segar', hex: '#10b981' },
  { name: 'Biru Amanah', hex: '#2563eb' },
  { name: 'Oranye Promo', hex: '#f97316' },
  { name: 'Rose Butik', hex: '#e11d48' },
  { name: 'Elegan Gelap', hex: '#0f172a' },
];

const SETTING_TABS = [
  { id: 'profile' as const, label: 'Profil & Status', icon: Store },
  { id: 'appearance' as const, label: 'Tampilan & Tema', icon: Palette },
  { id: 'whatsapp' as const, label: 'Template WhatsApp', icon: MessageSquareQuote },
  { id: 'shipping' as const, label: 'Lokasi & Explore', icon: MapPin },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const { settings, updateSettings } = useSettingsStore();
  const showToast = useFeedbackStore((state) => state.showToast);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'appearance' | 'whatsapp' | 'shipping'>('profile');
  const [saving, setSaving] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [provinces, setProvinces] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [loadingRegions, setLoadingRegions] = useState(false);

  // Local form state mirror
  const [form, setForm] = useState(settings);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [initialRecoveryEmail, setInitialRecoveryEmail] = useState('');

  useEffect(() => {
    setMounted(true);
    
    const fetchStoreSettings = async () => {
      if (user?.store_id) {
        const { data, error } = await supabase
          .from('stores')
          .select('*')
          .eq('id', user.store_id)
          .maybeSingle();
        
        if (data && !error) {
          const mappedSettings = {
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
            checkoutClicks: settings.checkoutClicks // keep local analytics
          };
          updateSettings(mappedSettings);
          setForm(mappedSettings);
        }
      }
    };

    const fetchProfile = async () => {
      if (user?.id) {
         const { data } = await supabase.from('profiles').select('email_recovery').eq('id', user.id).maybeSingle();
         if (data?.email_recovery) {
           setRecoveryEmail(data.email_recovery);
           setInitialRecoveryEmail(data.email_recovery);
         }
      }
    };

    fetchStoreSettings();
    fetchProfile();
    fetchProvinces();
  }, [user, supabase]); // Removed settings from dependency to avoid loop

  const fetchProvinces = async () => {
    const { data } = await supabase.from('provinces').select('*').order('name');
    if (data) setProvinces(data);
  };

  useEffect(() => {
    const fetchCities = async () => {
      if (form.originProvinceId) {
        setLoadingRegions(true);
        const { data } = await supabase
          .from('cities')
          .select('*')
          .eq('province_id', form.originProvinceId)
          .order('name');
        if (data) setCities(data);
        setLoadingRegions(false);
      } else {
        setCities([]);
      }
    };
    fetchCities();
  }, [form.originProvinceId, supabase]);

  if (!mounted) return null;

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation
    const fileExt = file.name.split('.').pop();
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
    if (!allowedExtensions.includes(fileExt?.toLowerCase() || '')) {
      showToast('Hanya diperbolehkan format JPG, PNG, atau WEBP.', 'warning');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran file maksimal 2MB.', 'warning');
      return;
    }

    setIsUploadingLogo(true);
    try {
      const { blob, extension } = await compressImageFile(file, {
        maxDimension: 512,
        quality: 0.85,
      });
      const safeName = sanitizeStorageFileName(file.name, extension);
      const fileName = `logos/${user?.store_id || 'unknown'}/${safeName}`;

      if (isMockMode()) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
          }
        };
        reader.readAsDataURL(blob);
        return;
      }

      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(fileName, blob, {
          contentType: extension === 'webp' ? 'image/webp' : 'image/jpeg',
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(data.path);

      setForm((prev) => ({ ...prev, logoUrl: publicUrl }));
    } catch (err: any) {
      showToast(`Gagal upload logo: ${err.message}. Pastikan bucket 'product-images' sudah dibuat di Supabase.`, 'error');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isMockMode() && !user?.store_id) {
       showToast("Sesi toko tidak ditemukan. Silakan muat ulang halaman.", 'error');
       return;
    }

    if (!form.storeName.trim()) {
       setActiveTab('profile');
       showToast('Nama toko wajib diisi.', 'error');
       return;
    }

    if (!form.messageTemplate.trim()) {
       setActiveTab('whatsapp');
       showToast('Template pesan WhatsApp tidak boleh kosong.', 'error');
       return;
    }

    setSaving(true);
    try {
      // Normalize WhatsApp Number: 08... -> 628...
      const normalizedWA = normalizeWhatsAppNumber(form.whatsappNumber);
      if (normalizedWA.length < 9) {
        setActiveTab('profile');
        throw new Error('Masukkan nomor WhatsApp yang valid (minimal 9 digit).');
      }

      const safeThemeColor = sanitizeHexColor(form.themeColor, '#22c55e');
      const safeFontFamily = sanitizeFontFamily(form.fontFamily, 'Inter');

      const sanitizedSlug = form.storeSlug
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '')
        .replace(/^-+|-+$/g, '');

      if (!sanitizedSlug) {
        setActiveTab('profile');
        throw new Error('Slug toko tidak valid. Gunakan huruf kecil, angka, dan tanda hubung (-).');
      }
      if (isReservedStoreSlug(sanitizedSlug)) {
        setActiveTab('profile');
        throw new Error(`Slug "${sanitizedSlug}" dicadangkan sistem TokoWA. Pilih nama tautan toko yang lain.`);
      }
      
      if (!isMockMode() && user?.store_id) {
        if (recoveryEmail && recoveryEmail !== initialRecoveryEmail) {
            const { error: updateAuthError } = await supabase.auth.updateUser({ email: recoveryEmail });
            if (updateAuthError) throw new Error(`Gagal update email: ${updateAuthError.message}`);

            const { error: profileError } = await supabase.from('profiles').upsert([{
               id: user.id,
               email_recovery: recoveryEmail
            }]);
            if (profileError) throw profileError;
            setInitialRecoveryEmail(recoveryEmail);
        }

        const safeTableCount = Math.min(200, Math.max(1, Number(form.tableCount) || 10));
        const parsedLat =
          form.latitude !== null && form.latitude !== undefined && Number.isFinite(Number(form.latitude))
            ? Number(form.latitude)
            : null;
        const parsedLng =
          form.longitude !== null && form.longitude !== undefined && Number.isFinite(Number(form.longitude))
            ? Number(form.longitude)
            : null;
        const normalizedHours = normalizeOperatingHours(form.operatingHours || DEFAULT_OPERATING_HOURS);

        const updatePayload: Record<string, any> = {
            store_name: form.storeName,
            whatsapp_number: normalizedWA,
            store_description: form.storeDescription,
            logo_url: form.logoUrl,
            theme_color: safeThemeColor,
            font_family: safeFontFamily,
            origin_province_id: form.originProvinceId || null,
            origin_city_id: form.originCityId || null,
            announcement_text: form.announcementText,
            message_template: form.messageTemplate,
            is_active: form.isActive,
            table_ordering_enabled: Boolean(form.tableOrderingEnabled),
            table_count: safeTableCount,
            store_category: form.storeCategory || 'Umum',
            area_label: (form.areaLabel || '').trim(),
            is_discoverable: Boolean(form.isDiscoverable),
            latitude: parsedLat,
            longitude: parsedLng,
            operating_hours: normalizedHours,
          };
        // Only include slug if it actually changed to avoid unique constraint violation
        if (sanitizedSlug !== settings.storeSlug) {
            updatePayload.slug = sanitizedSlug;
        }

        const { error } = await supabase
          .from('stores')
          .update(updatePayload)
          .eq('id', user.store_id);

        if (error) {
          if (error.code === '23505') {
            setActiveTab('profile');
            throw new Error('URL toko tersebut sudah digunakan toko lain. Silakan pilih URL lain.');
          }
          throw error;
        }
      }

      const safeTableCountSaved = Math.min(200, Math.max(1, Number(form.tableCount) || 10));
      const savedLat =
        form.latitude !== null && form.latitude !== undefined && Number.isFinite(Number(form.latitude))
          ? Number(form.latitude)
          : null;
      const savedLng =
        form.longitude !== null && form.longitude !== undefined && Number.isFinite(Number(form.longitude))
          ? Number(form.longitude)
          : null;

      const updatedForm = {
        ...form,
        storeSlug: sanitizedSlug,
        whatsappNumber: normalizedWA,
        themeColor: safeThemeColor,
        fontFamily: safeFontFamily,
        tableOrderingEnabled: Boolean(form.tableOrderingEnabled),
        tableCount: safeTableCountSaved,
        storeCategory: form.storeCategory || 'Umum',
        areaLabel: (form.areaLabel || '').trim(),
        isDiscoverable: Boolean(form.isDiscoverable),
        latitude: savedLat,
        longitude: savedLng,
        operatingHours: normalizeOperatingHours(form.operatingHours || DEFAULT_OPERATING_HOURS),
      };
      updateSettings(updatedForm);
      setForm(updatedForm);
      localStorage.setItem('merchant_token', sanitizedSlug);
      showToast('Pengaturan toko berhasil disimpan!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const appendTemplateVariable = (token: string) => {
    setForm((prev) => {
      const current = prev.messageTemplate || '';
      const separator = current.length === 0 || current.endsWith('\n') || current.endsWith(' ') ? '' : '\n';
      return { ...prev, messageTemplate: `${current}${separator}${token}` };
    });
  };

  const previewThemeColor = sanitizeHexColor(form.themeColor, '#22c55e');
  const previewFontFamily = sanitizeFontFamily(form.fontFamily, 'Inter');
  const liveOrigin = getSiteUrl();
  const liveHost = liveOrigin.replace(/^https?:\/\//, '');
  const suggestedSlug = form.storeName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  const canUseSuggestedSlug =
    Boolean(suggestedSlug) &&
    suggestedSlug !== form.storeSlug &&
    !isReservedStoreSlug(suggestedSlug);
  const renderedWaPreview = (form.messageTemplate || '')
    .replace(/\[ITEMS_LIST\]/g, '• 2x Keripik Pisang Lumer - Rp 30.000\n• 1x Sambal Roa Pedas - Rp 35.000')
    .replace(/\[TOTAL\]/g, 'Rp 65.000');

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Pengaturan Toko</h1>
        <p className="text-sm text-gray-500 mt-1">Atur profil TokoWA Anda, tema etalase, format pesan WhatsApp, dan lokasi pengiriman.</p>
      </div>

      {/* Category Pill Tabs (Mobile-First Scrollable) */}
      <div className="mb-6 -mx-1 px-1 overflow-x-auto no-scrollbar">
        <div className="inline-flex sm:flex flex-nowrap sm:flex-wrap gap-2 p-1.5 bg-white border border-gray-100 rounded-2xl shadow-sm min-w-max sm:min-w-0">
          {SETTING_TABS.map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  isTabActive
                    ? 'bg-primary-600 text-white shadow-sm shadow-primary-500/25'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isTabActive ? 'text-white' : 'text-primary-600'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <form onSubmit={handleSave} className="p-5 sm:p-6 md:p-8 space-y-8">
          {activeTab === 'profile' && (
            <div className="space-y-8">
              {/* Status Operasional Toko */}
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                  <div className={`p-1.5 rounded ${form.isActive ? 'bg-primary-100 text-primary-600' : 'bg-red-100 text-red-600'}`}>
                    <Power className="w-4 h-4" />
                  </div>
                  Status Operasional Toko
                </label>
                <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${form.isActive ? 'bg-primary-500 animate-pulse' : 'bg-red-500'}`} />
                      <p className="text-sm font-extrabold text-gray-900">{form.isActive ? 'Toko Sedang Buka' : 'Toko Sedang Libur'}</p>
                    </div>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                      {form.isActive
                        ? 'Pembeli dapat melihat etalase dan melakukan checkout produk via WhatsApp.'
                        : 'Tombol checkout akan disembunyikan sementara dan pembeli tidak bisa memesan.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, isActive: !prev.isActive }))}
                    className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-sm shrink-0 ${
                      form.isActive
                        ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
                        : 'bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                    {form.isActive ? 'Liburkan Toko' : 'Buka Toko Sekarang'}
                  </button>
                </div>
              </div>

              {/* Mode Order Meja / Kuliner Self-Order */}
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                  <div className={`p-1.5 rounded ${form.tableOrderingEnabled ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-500'}`}>
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  Mode Order Meja / Kuliner (Self-Order QR)
                </label>
                <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-block w-2.5 h-2.5 rounded-full ${form.tableOrderingEnabled ? 'bg-primary-500' : 'bg-gray-300'}`} />
                        <p className="text-sm font-extrabold text-gray-900">
                          {form.tableOrderingEnabled ? 'Order Meja Aktif (Kuliner & Hybrid)' : 'Mode Toko Online Standar'}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500 font-medium mt-1 max-w-xl">
                        {form.tableOrderingEnabled
                          ? 'Pembeli dapat scan QR di meja (?meja=XX) atau memilih Makan di Tempat saat checkout ke WhatsApp tanpa mengisi alamat kurir.'
                          : 'Aktifkan fitur ini jika Anda memiliki warung, kafe, atau kedai dan ingin menempelkan QR pesanan mandiri di setiap meja.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          tableOrderingEnabled: !prev.tableOrderingEnabled,
                        }))
                      }
                      className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-sm shrink-0 ${
                        form.tableOrderingEnabled
                          ? 'bg-primary-600 text-white hover:bg-primary-700'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-primary-300 hover:text-primary-700'
                      }`}
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      {form.tableOrderingEnabled ? 'Aktif (Klik Nonaktifkan)' : 'Aktifkan Order Meja'}
                    </button>
                  </div>

                  {form.tableOrderingEnabled && (
                    <div className="pt-3 border-t border-gray-200/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div className="max-w-xs w-full">
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Jumlah Meja Tersedia (Maks. 200)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={form.tableCount ?? 10}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              tableCount: Math.min(200, Math.max(1, Number(e.target.value) || 1)),
                            }))
                          }
                          className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-2.5 bg-white border outline-none font-extrabold text-gray-900"
                        />
                      </div>

                      <Link
                        href="/dashboard/marketing"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-primary-200 text-primary-700 hover:bg-primary-50 rounded-xl font-bold text-xs shadow-sm transition-colors"
                      >
                        <QrCode className="w-4 h-4" />
                        Cetak Kartu QR Meja di Marketing
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Jam Operasional Toko */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-700">
                    <div className="p-1.5 rounded bg-emerald-100 text-emerald-700">
                      <Clock className="w-4 h-4" />
                    </div>
                    Jam Operasional Toko (WIB)
                  </label>
                  {(form.storeSlug || settings.storeSlug) && (
                    <Link
                      href={`/${form.storeSlug || settings.storeSlug}/hours`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:underline"
                    >
                      Lihat Halaman Jam Buka
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>

                <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mr-1">
                      Preset Cepat:
                    </span>
                    {OPERATING_HOURS_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            operatingHours: preset.schedule.map((item) => ({ ...item })),
                          }))
                        }
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:border-primary-400 hover:text-primary-700 rounded-xl text-xs font-bold text-gray-700 transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="divide-y divide-gray-200/70 bg-white border border-gray-200/80 rounded-xl overflow-hidden">
                    {normalizeOperatingHours(form.operatingHours).map((row, idx) => (
                      <div
                        key={row.day}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center justify-between sm:justify-start gap-3 min-w-[140px]">
                          <span className="text-xs font-extrabold text-gray-800 w-16">{row.day}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const current = normalizeOperatingHours(form.operatingHours);
                              const updated = current.map((item, i) =>
                                i === idx ? { ...item, is_open: !item.is_open } : item
                              );
                              setForm((prev) => ({ ...prev, operatingHours: updated }));
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              row.is_open
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-600 border-red-200'
                            }`}
                          >
                            {row.is_open ? 'Buka' : 'Libur'}
                          </button>
                        </div>

                        {row.is_open ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={row.open}
                              onChange={(e) => {
                                const current = normalizeOperatingHours(form.operatingHours);
                                const updated = current.map((item, i) =>
                                  i === idx ? { ...item, open: e.target.value || '08:00' } : item
                                );
                                setForm((prev) => ({ ...prev, operatingHours: updated }));
                              }}
                              className="px-2.5 py-1.5 text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
                            />
                            <span className="text-xs font-bold text-gray-400">s/d</span>
                            <input
                              type="time"
                              value={row.close}
                              onChange={(e) => {
                                const current = normalizeOperatingHours(form.operatingHours);
                                const updated = current.map((item, i) =>
                                  i === idx ? { ...item, close: e.target.value || '21:00' } : item
                                );
                                setForm((prev) => ({ ...prev, operatingHours: updated }));
                              }}
                              className="px-2.5 py-1.5 text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
                            />
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-gray-400 italic">
                            Tutup / Hanya terima pesan terjadwal
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* Logo Section */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">Logo Toko (Opsional)</label>
                <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                  <div className="w-24 h-24 shrink-0 bg-gray-50 rounded-2xl border-2 border-gray-200 border-dashed flex items-center justify-center overflow-hidden relative group">
                    {form.logoUrl ? (
                      <img src={form.logoUrl} className="w-full h-full object-cover" alt="Logo" />
                    ) : (
                      <ImageIcon className="w-10 h-10 text-gray-300" />
                    )}
                    {isUploadingLogo && (
                      <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-4">
                    <div className="flex flex-wrap gap-3">
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          disabled={isUploadingLogo}
                        />
                        <button
                          type="button"
                          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-all shadow-sm"
                        >
                          <FileUp className="w-4 h-4 text-primary-600" />
                          {isUploadingLogo ? 'Mengunggah...' : 'Upload Logo Baru'}
                        </button>
                      </div>
                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, logoUrl: '' })}
                          className="px-5 py-2.5 bg-red-50 text-red-600 border border-red-100 rounded-xl font-bold text-sm hover:bg-red-100 transition-all"
                        >
                          Hapus Logo
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <LinkIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="url"
                        placeholder="Atau tempel URL logo di sini..."
                        value={form.logoUrl || ''}
                        onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                        className="w-full sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 pl-11 p-3 bg-gray-50 border outline-none font-medium text-gray-900 transition-colors"
                      />
                    </div>
                    <p className="text-[11px] text-gray-400 font-medium leading-relaxed">
                      Disarankan gambar persegi (1:1) dengan resolusi minimal 512x512px. Format: JPG, PNG, WEBP.
                    </p>
                  </div>
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* Identity Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Nama Toko</label>
                  <input
                    type="text"
                    value={form.storeName}
                    onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                    required
                    className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="block text-sm font-bold text-gray-700">
                      Link Etalase / URL Toko (Slug)
                    </label>
                    {canUseSuggestedSlug && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, storeSlug: suggestedSlug }))}
                        className="text-[11px] font-extrabold text-primary-700 bg-primary-50 hover:bg-primary-100 border border-primary-200 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        Ikuti Nama Toko ({suggestedSlug})
                      </button>
                    )}
                  </div>
                  <div className="flex items-center rounded-xl shadow-sm overflow-hidden border border-gray-200 bg-gray-50 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
                    <span className="bg-gray-100 border-r border-gray-200 text-gray-500 font-semibold text-xs sm:text-sm px-3 py-3.5 shrink-0 select-none">
                      {liveHost}/
                    </span>
                    <input
                      type="text"
                      required
                      value={form.storeSlug}
                      onChange={(e) => setForm({ ...form, storeSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                      className="flex-1 min-w-0 px-3 py-3.5 text-sm bg-transparent outline-none font-bold text-gray-900"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 flex items-start gap-1.5 font-medium leading-relaxed">
                    <LinkIcon className="w-3.5 h-3.5 text-primary-500 shrink-0 mt-0.5" />
                    <span>
                      Link aktif:{' '}
                      <strong className="text-gray-800 break-all">
                        {liveOrigin}/{form.storeSlug || '...'}
                      </strong>
                      . Mengubah Nama Toko tidak otomatis mengganti URL ini agar QR/link lama tidak tiba-tiba mati.
                    </span>
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Nomor WhatsApp Admin (Routing Checkout Area)</label>
                  <div className="relative rounded-xl shadow-sm max-w-lg">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Phone className="h-5 w-5 text-primary-600" />
                    </div>
                    <input
                      type="tel"
                      required
                      value={form.whatsappNumber}
                      onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                      className="pl-12 block w-full sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors"
                      placeholder="Awalan 62 (Tanpa + atau 0)"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2.5 font-medium">Integrasi utama; seluruh pesanan dari pelanggan dikirim ke nomor WhatsApp ini.</p>
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* Bio / Store Description */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Bio / Deskripsi Toko</label>
                <textarea
                  rows={3}
                  value={form.storeDescription || ''}
                  onChange={(e) => setForm({ ...form, storeDescription: e.target.value })}
                  placeholder="Contoh: Toko sembako murah dan lengkap, melayani pengiriman cepat ke seluruh kota."
                  className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-medium text-gray-900 transition-colors resize-y text-sm leading-relaxed"
                />
                <p className="text-xs text-gray-400 mt-2 font-medium">Deskripsi singkat toko Anda yang akan ditampilkan di halaman publik &amp; footer.</p>
              </div>

              {/* Email Akun */}
              <div className="pt-6 border-t border-gray-100">
                <label className="block text-sm font-bold text-gray-700 mb-2">Email Akun &amp; Pemulihan Password</label>
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="w-full max-w-lg sm:text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors"
                  placeholder="Contoh: email.anda@gmail.com"
                />
                <p className="text-xs text-gray-500 mt-2.5 font-medium">Mengubah email di sini juga mengubah alamat email login akun Anda setelah tautan konfirmasi disetujui.</p>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-8">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                  <div className="bg-primary-100 p-1.5 rounded text-primary-600"><Palette className="w-4 h-4" /></div>
                  Kustomisasi Tampilan Etalase
                </label>
                <p className="text-xs text-gray-500 font-medium">Pilih warna merek dan tipografi agar etalase selaras dengan identitas usaha Anda.</p>
              </div>

              {/* Preset Color Swatches + Custom Color + Font */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-3">Pilihan Warna Cepat TokoWA</label>
                    <div className="flex flex-wrap gap-2.5">
                      {THEME_PRESETS.map((preset) => {
                        const isSelected = previewThemeColor.toLowerCase() === preset.hex.toLowerCase();
                        return (
                          <button
                            key={preset.hex}
                            type="button"
                            onClick={() => setForm({ ...form, themeColor: preset.hex })}
                            title={preset.name}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                              isSelected
                                ? 'border-gray-900 bg-gray-50 text-gray-900 shadow-sm ring-2 ring-primary-500/30'
                                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full flex items-center justify-center border border-black/10 shrink-0"
                              style={{ backgroundColor: preset.hex }}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                            </span>
                            {preset.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-2.5">Warna Custom (HEX)</label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={previewThemeColor}
                          onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                          className="w-12 h-12 rounded-xl cursor-pointer border-2 border-gray-200 shadow-sm shrink-0"
                        />
                        <input
                          type="text"
                          value={form.themeColor || '#22c55e'}
                          onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                          className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-bold text-gray-900 uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-2.5">Jenis Huruf (Font)</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                          <Type className="h-4 w-4 text-gray-400" />
                        </div>
                        <select
                          value={form.fontFamily || 'Inter'}
                          onChange={(e) => setForm({ ...form, fontFamily: e.target.value })}
                          className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 pl-10 p-3 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors"
                        >
                          <option value="Inter">Inter (Modern &amp; Clean)</option>
                          <option value="Roboto">Roboto (Sleek)</option>
                          <option value="Montserrat">Montserrat (Stylish)</option>
                          <option value="Outfit">Outfit (Playful)</option>
                          <option value="Poppins">Poppins (Friendly)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Announcement Bar */}
                  <div className="pt-4 border-t border-gray-100">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Banner Promo Berjalan (Announcement Bar)</label>
                    <textarea
                      rows={2}
                      value={form.announcementText || ''}
                      onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                      placeholder="Contoh: 🚚 Gratis Ongkir se-Jawa dengan minimal belanja Rp200rb | ⚡ Flash Sale!"
                      className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors resize-y text-sm leading-relaxed"
                    />
                    <p className="text-xs text-gray-400 mt-1.5 font-medium">Teks ini meluncur (marquee) di bagian paling atas etalase publik Anda.</p>
                  </div>
                </div>

                {/* Live Mini Store Card Preview */}
                <div className="bg-gray-50 rounded-2xl border border-gray-200/80 p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-500">
                        <Eye className="w-3.5 h-3.5 text-primary-600" />
                        Pratinjau Kartu Toko
                      </span>
                      <span className="text-[11px] font-bold text-gray-400">Font: {previewFontFamily}</span>
                    </div>

                    <div
                      className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm"
                      style={{ fontFamily: `${previewFontFamily}, sans-serif` }}
                    >
                      <div
                        className="px-3.5 py-2 text-[11px] font-bold text-white truncate"
                        style={{ backgroundColor: previewThemeColor }}
                      >
                        {form.announcementText?.trim() || '✨ Selamat datang! Promo spesial hari ini menanti Anda.'}
                      </div>

                      <div className="p-4 space-y-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg shrink-0 overflow-hidden shadow-sm"
                            style={{ backgroundColor: previewThemeColor }}
                          >
                            {form.logoUrl ? (
                              <img src={form.logoUrl} alt="Preview Logo" className="w-full h-full object-cover" />
                            ) : (
                              (form.storeName || 'T').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-extrabold text-sm text-gray-900 truncate">
                                {form.storeName || 'Nama Toko Anda'}
                              </p>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                  form.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {form.isActive ? 'Buka' : 'Libur'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                              {form.storeDescription?.trim() || 'Belanja hemat dan cepat langsung terhubung ke WhatsApp toko kami.'}
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-gray-100 pt-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-gray-800">Contoh Produk Unggulan</p>
                            <p className="text-sm font-black mt-0.5" style={{ color: previewThemeColor }}>Rp 35.000</p>
                          </div>
                          <span
                            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm"
                            style={{ backgroundColor: previewThemeColor }}
                          >
                            Beli via WA
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-400 font-medium mt-3">
                    Tampilan di atas adalah simulasi real-time sebelum Anda menekan tombol Simpan.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'whatsapp' && (
            <div className="space-y-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                  <div className="bg-primary-100 p-1.5 rounded text-primary-600"><MessageSquareQuote className="w-4 h-4" /></div>
                  Generator Template Pesan Checkout WhatsApp
                </label>
                <p className="text-xs text-gray-500 font-medium">Sesuaikan salam pembuka dan format rincian pesanan yang dikirim pembeli ke WhatsApp Anda.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => appendTemplateVariable('[ITEMS_LIST]')}
                      className="px-3 py-1.5 rounded-lg bg-primary-50 text-primary-700 border border-primary-200 text-xs font-extrabold hover:bg-primary-100 transition-colors"
                    >
                      + [ITEMS_LIST]
                    </button>
                    <button
                      type="button"
                      onClick={() => appendTemplateVariable('[TOTAL]')}
                      className="px-3 py-1.5 rounded-lg bg-primary-50 text-primary-700 border border-primary-200 text-xs font-extrabold hover:bg-primary-100 transition-colors"
                    >
                      + [TOTAL]
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({ ...prev, messageTemplate: DEFAULT_TEMPLATE }));
                        showToast('Template dikembalikan ke standar TokoWA.', 'info');
                      }}
                      className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Template
                    </button>
                  </div>

                  <textarea
                    required
                    value={form.messageTemplate}
                    onChange={(e) => setForm({ ...form, messageTemplate: e.target.value })}
                    rows={8}
                    className="block w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-4 bg-gray-50 border outline-none font-medium text-gray-900 transition-colors resize-y leading-relaxed text-sm"
                  />

                  <div className="text-xs text-gray-500 mt-3 font-medium p-4 bg-primary-50/40 border border-primary-100 rounded-xl leading-relaxed">
                    <span className="font-bold text-primary-900 block mb-1">Panduan Variabel Otomatis:</span>
                    • <code className="text-primary-700 bg-white px-1.5 py-0.5 rounded font-bold border border-primary-200">[ITEMS_LIST]</code> mencetak daftar produk, jumlah, dan subtotal.<br />
                    • <code className="text-primary-700 bg-white px-1.5 py-0.5 rounded font-bold border border-primary-200">[TOTAL]</code> mencetak total belanja akhir dalam Rupiah.
                  </div>
                </div>

                {/* Live WhatsApp Chat Bubble Preview (#DCF8C6) */}
                <div className="rounded-2xl border border-gray-200 overflow-hidden shadow-sm bg-[#EFEAE2]">
                  <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center font-black text-xs text-white shrink-0">
                        WA
                      </div>
                      <div>
                        <p className="text-xs font-extrabold leading-tight">{form.storeName || 'TokoWA Admin'}</p>
                        <p className="text-[10px] text-emerald-100">+{normalizeWhatsAppNumber(form.whatsappNumber || '628123456789')}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded-full">
                      Pratinjau Chat
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 flex justify-end">
                    <div className="max-w-full sm:max-w-[92%] bg-[#DCF8C6] text-gray-900 rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm border border-[#bfe6a4]">
                      <p className="text-xs sm:text-[13px] whitespace-pre-wrap leading-relaxed font-medium break-words">
                        {renderedWaPreview || 'Tulis template pesan WhatsApp Anda di sebelah kiri untuk melihat hasilnya di sini.'}
                      </p>
                      <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-emerald-800/70 font-bold">
                        <span>14:32</span>
                        <span>✓✓</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="space-y-8">
              {/* Explore Toko Terdekat Opt-In & Koordinat */}
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-800">
                      <div className="bg-primary-100 p-1.5 rounded text-primary-600">
                        <Compass className="w-4 h-4" />
                      </div>
                      Tampil di Explore Toko Terdekat
                    </label>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                      Izinkan calon pembeli di sekitar Anda menemukan toko ini di halaman direktori{' '}
                      <Link href="/explore" target="_blank" className="text-primary-600 font-bold hover:underline">
                        /explore
                      </Link>
                      .
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, isDiscoverable: !prev.isDiscoverable }))
                    }
                    className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-sm shrink-0 ${
                      form.isDiscoverable
                        ? 'bg-primary-600 text-white hover:bg-primary-700'
                        : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                    }`}
                  >
                    <Compass className="w-4 h-4" />
                    {form.isDiscoverable ? 'Tampil di Explore (Aktif)' : 'Sembunyikan dari Explore'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl">
                  <div>
                    <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-2">
                      Kategori Usaha
                    </label>
                    <select
                      value={form.storeCategory || 'Umum'}
                      onChange={(e) => setForm({ ...form, storeCategory: e.target.value })}
                      className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900"
                    >
                      {STORE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-2">
                      Area / Kecamatan (Ditampilkan Publik)
                    </label>
                    <input
                      type="text"
                      value={form.areaLabel || ''}
                      onChange={(e) => setForm({ ...form, areaLabel: e.target.value })}
                      placeholder="Contoh: Kemang / Lowokwaru"
                      className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900"
                    />
                  </div>
                </div>

                {/* GPS Coordinate Capture */}
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 sm:p-5 max-w-3xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary-600" />
                        Titik Koordinat Jarak (Opsional)
                      </p>
                      <p className="text-xs text-gray-500 font-medium mt-0.5">
                        Klik tombol GPS saat berada di toko agar pembeli terdekat dapat melihat jarak (km) ke toko Anda.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={locatingGps}
                      onClick={() => {
                        if (typeof navigator === 'undefined' || !navigator.geolocation) {
                          showToast('Browser Anda tidak mendukung deteksi lokasi GPS.', 'warning');
                          return;
                        }
                        setLocatingGps(true);
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const lat = Number(pos.coords.latitude.toFixed(6));
                            const lng = Number(pos.coords.longitude.toFixed(6));
                            setForm((prev) => ({
                              ...prev,
                              latitude: lat,
                              longitude: lng,
                              isDiscoverable: true,
                            }));
                            showToast(
                              'Koordinat GPS berhasil diambil! Klik Simpan Pengaturan untuk menerbitkan.',
                              'success'
                            );
                            setLocatingGps(false);
                          },
                          () => {
                            showToast(
                              'Gagal mengakses GPS. Pastikan izin lokasi browser aktif atau isi koordinat manual.',
                              'error'
                            );
                            setLocatingGps(false);
                          },
                          { enableHighAccuracy: true, timeout: 10000 }
                        );
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-xs shadow-sm transition-colors shrink-0 disabled:opacity-60"
                    >
                      {locatingGps ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MapPin className="w-4 h-4" />
                      )}
                      {locatingGps ? 'Mendeteksi Lokasi...' : 'Ambil Koordinat GPS Sekarang'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 mb-1">
                        Latitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={form.latitude ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            latitude: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        placeholder="Misal: -6.208763"
                        className="w-full text-xs sm:text-sm border-gray-200 rounded-xl p-2.5 bg-white border outline-none font-mono font-bold text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 mb-1">
                        Longitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={form.longitude ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            longitude: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        placeholder="Misal: 106.845599"
                        className="w-full text-xs sm:text-sm border-gray-200 rounded-xl p-2.5 bg-white border outline-none font-mono font-bold text-gray-800"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                      Koordinat hanya dipakai untuk menghitung jarak estimasi (km) dan tidak ditampilkan ke pembeli.
                    </span>
                    {form.latitude != null && form.longitude != null && (
                      <div className="flex items-center gap-3">
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${form.latitude}&mlon=${form.longitude}#map=16/${form.latitude}/${form.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary-600 font-bold hover:underline"
                        >
                          Cek Titik Peta <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, latitude: null, longitude: null })}
                          className="text-red-500 font-bold hover:underline"
                        >
                          Hapus Koordinat
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* Shipping Origin Region */}
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                  <div className="bg-primary-100 p-1.5 rounded text-primary-600"><Truck className="w-4 h-4" /></div>
                  Kota / Provinsi Asal (Pengiriman &amp; Filter Kota)
                </label>
                <p className="text-xs text-gray-500 font-medium">Dipakai untuk menghitung estimasi ongkos kirim paket dan filter pencarian kota di halaman Explore.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl">
                <div>
                  <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-2.5">Provinsi Asal</label>
                  <select
                    value={form.originProvinceId || ''}
                    onChange={(e) => setForm({ ...form, originProvinceId: Number(e.target.value), originCityId: undefined })}
                    className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors"
                  >
                    <option value="">Pilih Provinsi</option>
                    {provinces.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-2.5">Kota/Kabupaten Asal</label>
                  <select
                    value={form.originCityId || ''}
                    onChange={(e) => setForm({ ...form, originCityId: Number(e.target.value) })}
                    disabled={!form.originProvinceId || loadingRegions}
                    className="w-full text-sm border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3.5 bg-gray-50 border outline-none font-bold text-gray-900 transition-colors disabled:opacity-50"
                  >
                    <option value="">{loadingRegions ? 'Memuat...' : 'Pilih Kota'}</option>
                    {cities.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-gray-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto flex items-center justify-center gap-2.5 bg-primary-600 hover:bg-primary-700 text-white px-8 py-3.5 rounded-xl font-bold transition-all shadow-lg shadow-primary-500/30 active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan Utama'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
