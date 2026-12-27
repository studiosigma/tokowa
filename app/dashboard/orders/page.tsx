"use client";

import Link from 'next/link';
import {
  MessageSquare,
  ExternalLink,
  Filter,
  Loader2,
  Calendar,
  X,
  Package,
  Search,
  ShoppingBag,
  Wallet,
  RefreshCw,
  Download,
  CheckCircle2,
  Circle,
  ArrowUpDown,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { createClient } from '../../../lib/supabase/client';
import { isMockMode, normalizeWhatsAppNumber } from '../../../lib/env';
import { normalizeSelectedVariants, formatSelectedVariantsText } from '../../../lib/variants';
import { useState, useEffect, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';

const formatRupiah = (number: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

export default function OrdersLogPage() {
  const { settings } = useSettingsStore();
  const { user } = useAuthStore();
  const showToast = useFeedbackStore((state) => state.showToast);
  const supabase = createClient();

  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [checkFilter, setCheckFilter] = useState<'all' | 'unchecked' | 'checked'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'total_desc' | 'items_desc'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkedOrderIds, setCheckedOrderIds] = useState<string[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [orderDetails, setOrderDetails] = useState<any[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const storageKey = `tokowa-checked-orders-${user?.store_id || 'mock'}`;
  const cleanWaNumber = normalizeWhatsAppNumber(settings.whatsappNumber);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCheckedOrderIds(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  const toggleCheckedOrder = (orderId: string) => {
    setCheckedOrderIds((prev) => {
      const isAlreadyChecked = prev.includes(orderId);
      const next = isAlreadyChecked ? prev.filter((id) => id !== orderId) : [...prev, orderId];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const fetchOrderDetails = async (order: any) => {
    setSelectedOrder(order);
    setOrderDetails([]);
    setCopiedSummary(false);
    setLoadingDetails(true);
    try {
      if (isMockMode()) {
        setOrderDetails([]);
        return;
      }
      const { data, error } = await supabase
        .from('order_items')
        .select(`
          quantity,
          price_at_checkout,
          selected_variants,
          item_note,
          products (name, image_url)
        `)
        .eq('log_id', order.id);

      if (error) throw error;
      setOrderDetails(data || []);
    } catch (err) {
      console.error("Gagal mengambil detail pesanan:", err);
      showToast('Gagal memuat detail item pesanan.', 'error');
    } finally {
      setLoadingDetails(false);
    }
  };

  const fetchLogs = useCallback(async (isManualRefresh = false) => {
    if (!user?.store_id || isMockMode()) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setFetchError(null);

    try {
      const { data, error } = await supabase
        .from('checkout_logs')
        .select('*')
        .eq('store_id', user.store_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLogs(data || []);
      if (isManualRefresh) showToast('Data checkout diperbarui.', 'info');
    } catch (err: any) {
      console.error("Gagal mengambil log checkout:", err);
      setFetchError(err?.message || 'Gagal memuat log checkout dari server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.store_id, supabase, showToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const threshold =
      timeFilter === 'today'
        ? startOfToday
        : timeFilter === '7d'
          ? now.getTime() - 7 * 86400000
          : timeFilter === '30d'
            ? now.getTime() - 30 * 86400000
            : 0;

    const normalizedSearch = searchQuery.trim().toLowerCase().replace(/^#/, '');

    const result = logs.filter((log) => {
      const matchesTime =
        timeFilter === 'all' || new Date(log.created_at).getTime() >= threshold;
      const sessionCode = String(log.id || '').substring(0, 8).toLowerCase();
      const matchesSearch = !normalizedSearch || sessionCode.includes(normalizedSearch);
      const isChecked = checkedOrderIds.includes(log.id);
      const matchesCheck =
        checkFilter === 'all'
          ? true
          : checkFilter === 'checked'
            ? isChecked
            : !isChecked;
      return matchesTime && matchesSearch && matchesCheck;
    });

    if (sortBy === 'newest') return result;

    return [...result].sort((a, b) => {
      if (sortBy === 'total_desc') return (Number(b.total_price) || 0) - (Number(a.total_price) || 0);
      return (Number(b.items_count) || 0) - (Number(a.items_count) || 0);
    });
  }, [logs, timeFilter, checkFilter, sortBy, searchQuery, checkedOrderIds]);

  const orderSummary = useMemo(() => {
    return filteredLogs.reduce(
      (acc, log) => {
        const isChecked = checkedOrderIds.includes(log.id);
        return {
          count: acc.count + 1,
          revenue: acc.revenue + (Number(log.total_price) || 0),
          items: acc.items + (Number(log.items_count) || 0),
          unchecked: acc.unchecked + (isChecked ? 0 : 1),
        };
      },
      { count: 0, revenue: 0, items: 0, unchecked: 0 }
    );
  }, [filteredLogs, checkedOrderIds]);

  const handleExportOrders = () => {
    if (filteredLogs.length === 0) return;

    const rows = filteredLogs.map((log, idx) => ({
      No: idx + 1,
      'ID Sesi': `#${String(log.id || '').substring(0, 8).toUpperCase()}`,
      'Waktu Masuk': new Date(log.created_at).toLocaleString('id-ID'),
      'Jumlah Item': Number(log.items_count) || 0,
      'Estimasi Total (Rp)': Number(log.total_price) || 0,
      Status: checkedOrderIds.includes(log.id) ? 'Sudah Dicek' : 'Belum Dicek',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [{ wch: 5 }, { wch: 14 }, { wch: 24 }, { wch: 13 }, { wch: 20 }, { wch: 15 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Checkout WA');
    XLSX.writeFile(workbook, `rekap_order_${settings.storeSlug || 'tokowa'}.xlsx`);
    showToast(`Rekap ${filteredLogs.length} order berhasil diunduh ke Excel!`, 'success');
  };

  const handleCopyOrderSummary = () => {
    if (!selectedOrder) return;
    const sessionCode = String(selectedOrder.id || '').substring(0, 8).toUpperCase();
    const itemLines =
      orderDetails.length > 0
        ? orderDetails
            .map((item) => {
              const name = item.products?.name || 'Produk';
              const qty = Number(item.quantity) || 1;
              const subtotal = (Number(item.price_at_checkout) || 0) * qty;
              const variants = normalizeSelectedVariants(item.selected_variants);
              const variantText = formatSelectedVariantsText(variants);
              const variantPart = variantText ? ` (${variantText})` : '';
              const notePart =
                typeof item.item_note === 'string' && item.item_note.trim()
                  ? `\n  Catatan: ${item.item_note.trim()}`
                  : '';
              return `• ${qty}x ${name}${variantPart} (${formatRupiah(subtotal)})${notePart}`;
            })
            .join('\n')
        : `• ${selectedOrder.items_count} Produk`;

    const summaryText = [
      `*Rekap Pesanan #${sessionCode}*`,
      `Toko: ${settings.storeName}`,
      `Waktu: ${new Date(selectedOrder.created_at).toLocaleString('id-ID')}`,
      '',
      itemLines,
      '',
      `*Total: ${formatRupiah(selectedOrder.total_price)}*`,
    ].join('\n');

    navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    showToast('Ringkasan pesanan berhasil disalin!', 'success');
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Rekap Data Checkout</h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Log klik pesanan yang diteruskan ke WhatsApp <strong>+{cleanWaNumber || settings.whatsappNumber}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchLogs(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs sm:text-sm font-bold hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-primary-600 ${refreshing ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
          <button
            type="button"
            onClick={handleExportOrders}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs sm:text-sm font-bold hover:bg-emerald-100 transition-colors shadow-sm disabled:opacity-45 disabled:pointer-events-none"
          >
            <Download className="w-4 h-4" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Ringkasan Order Card Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#25D366]/15 text-[#16A34A] flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Checkout WA</p>
            <p className="text-lg sm:text-xl font-black text-gray-900">{orderSummary.count} Sesi</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Estimasi Omzet</p>
            <p className="text-lg sm:text-xl font-black text-primary-600 truncate">{formatRupiah(orderSummary.revenue)}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Item Terpilih</p>
            <p className="text-lg sm:text-xl font-black text-gray-900">{orderSummary.items} Produk</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCheckFilter((prev) => (prev === 'unchecked' ? 'all' : 'unchecked'))}
          className={`text-left bg-white rounded-2xl border p-4 shadow-sm flex items-center gap-3 transition-all ${
            checkFilter === 'unchecked'
              ? 'border-primary-500 ring-2 ring-primary-100'
              : 'border-gray-100 hover:border-gray-200'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Circle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Belum Dicek</p>
            <p className="text-lg sm:text-xl font-black text-gray-900">{orderSummary.unchecked} Sesi</p>
          </div>
        </button>
      </div>

      {/* Bar Filter & Pencarian */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari #ID Sesi..."
                className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs sm:text-sm font-bold text-gray-900 outline-none focus:border-primary-500"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <div className="flex items-center gap-1 bg-white border border-gray-200 p-1 rounded-xl overflow-x-auto no-scrollbar">
                <Filter className="w-3.5 h-3.5 text-gray-400 ml-2 mr-1 shrink-0" />
                {[
                  { key: 'all', label: 'Semua' },
                  { key: 'today', label: 'Hari Ini' },
                  { key: '7d', label: '7 Hari' },
                  { key: '30d', label: '30 Hari' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTimeFilter(opt.key as typeof timeFilter)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                      timeFilter === opt.key
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Urutkan checkout"
                  className="h-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 outline-none focus:border-primary-500"
                >
                  <option value="newest">Terbaru</option>
                  <option value="total_desc">Nominal Tertinggi</option>
                  <option value="items_desc">Item Terbanyak</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { key: 'all' as const, label: 'Semua Status' },
                { key: 'unchecked' as const, label: 'Belum Dicek' },
                { key: 'checked' as const, label: 'Sudah Dicek' },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setCheckFilter(pill.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                    checkFilter === pill.key
                      ? 'bg-gray-900 text-white'
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-medium text-gray-400">
              Status cek tersimpan otomatis di perangkat ini.
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-b border-emerald-100 bg-emerald-50/60 flex items-start gap-3.5">
          <div className="bg-[#25D366]/20 p-2 rounded-xl text-[#15803D] shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed font-medium">
            <strong>Info Penting:</strong>{' '}Karena WhatsApp memakai enkripsi end-to-end, log ini merekam setiap klik &ldquo;Checkout&rdquo; dari etalase. Tetap konfirmasi transfer dan pengiriman langsung di chat WhatsApp Admin Anda.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin mb-3" />
            <p className="text-sm text-gray-500 font-bold">Memuat log checkout...</p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-3">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-gray-900 font-extrabold text-base">Gagal Memuat Data Checkout</h3>
            <p className="text-xs sm:text-sm text-gray-500 max-w-sm mt-1 mb-5">{fetchError}</p>
            <button
              type="button"
              onClick={() => fetchLogs(true)}
              className="px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-700 transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-gray-900 font-extrabold text-lg">
              {logs.length === 0 ? 'Belum Ada Checkout Masuk' : 'Tidak Ada Hasil yang Cocok'}
            </h3>
            <p className="text-sm text-gray-500 max-w-sm mt-1 mb-6">
              {logs.length === 0
                ? 'Setiap pelanggan yang klik tombol Checkout WhatsApp dari etalase akan tercatat otomatis di sini.'
                : 'Coba ubah rentang waktu, filter status cek, atau kata kunci #ID sesi.'}
            </p>
            {logs.length === 0 ? (
              <Link
                href="/dashboard/marketing"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors shadow-sm"
              >
                Bagikan Link &amp; QR Toko
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTimeFilter('all');
                  setCheckFilter('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-200 transition-colors"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-gray-100">
              {filteredLogs.map((log) => {
                const isChecked = checkedOrderIds.includes(log.id);
                return (
                  <div key={log.id} className={`p-4 space-y-3 ${isChecked ? 'bg-gray-50/60' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-800 text-xs font-extrabold font-mono">
                            #{log.id.substring(0, 8).toUpperCase()}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCheckedOrder(log.id)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-colors ${
                              isChecked
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {isChecked ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                            {isChecked ? 'Sudah Dicek' : 'Belum Dicek'}
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 font-medium mt-1.5">
                          {new Date(log.created_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-primary-600 text-base">{formatRupiah(log.total_price)}</p>
                        <p className="text-[11px] font-bold text-gray-500">{log.items_count} Produk</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => fetchOrderDetails(log)}
                        className="py-2.5 px-3 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors"
                      >
                        Lihat Detail
                      </button>
                      <a
                        href={`https://wa.me/${cleanWaNumber || settings.whatsappNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#128C7E] transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        Buka WA <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 text-sm">
                    <th className="p-5 font-bold">ID Sesi</th>
                    <th className="p-5 font-bold">Waktu Masuk</th>
                    <th className="p-5 font-bold">Jumlah Item</th>
                    <th className="p-5 font-bold">Total Harga</th>
                    <th className="p-5 font-bold">Status Cek</th>
                    <th className="p-5 font-bold text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredLogs.map((log) => {
                    const isChecked = checkedOrderIds.includes(log.id);
                    return (
                      <tr key={log.id} className={`hover:bg-gray-50/70 transition-colors ${isChecked ? 'bg-gray-50/40' : ''}`}>
                        <td className="p-5 font-bold text-gray-900 text-xs font-mono">#{log.id.substring(0, 8).toUpperCase()}</td>
                        <td className="p-5 text-gray-600">
                          {new Date(log.created_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-5 text-gray-900 font-medium">{log.items_count} Produk</td>
                        <td className="p-5 font-extrabold text-primary-600">{formatRupiah(log.total_price)}</td>
                        <td className="p-5">
                          <button
                            type="button"
                            onClick={() => toggleCheckedOrder(log.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                              isChecked
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {isChecked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                            {isChecked ? 'Sudah Dicek' : 'Belum Dicek'}
                          </button>
                        </td>
                        <td className="p-5 text-right">
                          <div className="flex items-center justify-end gap-2.5">
                            <button
                              onClick={() => fetchOrderDetails(log)}
                              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 font-bold hover:text-primary-600 hover:border-primary-200 transition-colors text-xs"
                            >
                              Lihat Detail
                            </button>
                            <a
                              href={`https://wa.me/${cleanWaNumber || settings.whatsappNumber}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-[#25D366] text-white font-bold hover:bg-[#128C7E] inline-flex items-center gap-1 text-xs transition-colors"
                            >
                              Buka WA <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">Detail Pesanan #{selectedOrder.id.substring(0, 8).toUpperCase()}</h2>
                <p className="text-xs text-gray-500 font-medium mt-0.5">
                  {new Date(selectedOrder.created_at).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleCheckedOrder(selectedOrder.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                    checkedOrderIds.includes(selectedOrder.id)
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {checkedOrderIds.includes(selectedOrder.id) ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  {checkedOrderIds.includes(selectedOrder.id) ? 'Sudah Dicek' : 'Tandai Dicek'}
                </button>
                <button 
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 max-h-[55vh] overflow-y-auto">
              {loadingDetails ? (
                <div className="py-12 flex flex-col items-center justify-center">
                  <Loader2 className="w-8 h-8 text-primary-500 animate-spin mb-3" />
                  <p className="text-sm text-gray-500 font-bold">Mengambil data produk...</p>
                </div>
              ) : orderDetails.length === 0 ? (
                <div className="py-10 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 px-4">
                  <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-600">Rincian item tidak tersedia</p>
                  <p className="text-xs text-gray-400 mt-1">Total {selectedOrder.items_count} produk tercatat pada sesi checkout ini.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orderDetails.map((item, i) => {
                    const variants = normalizeSelectedVariants(item.selected_variants);
                    const note = typeof item.item_note === 'string' ? item.item_note.trim() : '';
                    return (
                    <div key={i} className="flex gap-4 p-3 rounded-xl border border-gray-50 bg-gray-50/30">
                      {item.products?.image_url ? (
                        <img 
                          src={item.products.image_url} 
                          alt={item.products?.name || 'Produk'} 
                          className="w-16 h-16 rounded-lg object-cover bg-white shrink-0" 
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                          <Package className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-gray-900 leading-tight">{item.products?.name || 'Produk Dihapus'}</h4>
                        {variants.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {variants.map((v, vIdx) => (
                              <span
                                key={`${v.group}-${vIdx}`}
                                className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold"
                              >
                                {v.group}: {v.option}
                              </span>
                            ))}
                          </div>
                        )}
                        {note && (
                          <p className="mt-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-2 py-0.5 w-fit max-w-full">
                            Catatan: {note}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs font-bold text-primary-600">{formatRupiah(item.price_at_checkout)}</span>
                          <span className="text-[10px] text-gray-400 font-bold">x {item.quantity}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-extrabold text-gray-900">{formatRupiah(item.price_at_checkout * item.quantity)}</p>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-100 bg-gray-50/50">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">Total Pesanan</span>
                <span className="text-xl font-extrabold text-primary-600">{formatRupiah(selectedOrder.total_price)}</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyOrderSummary}
                  className="py-3 px-4 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all inline-flex items-center justify-center gap-2 text-sm"
                >
                  {copiedSummary ? <Check className="w-4 h-4 text-primary-600" /> : <Copy className="w-4 h-4" />}
                  {copiedSummary ? 'Tersalin' : 'Salin Rincian'}
                </button>
                <a
                  href={`https://wa.me/${cleanWaNumber || settings.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 bg-[#25D366] text-white rounded-xl font-bold hover:bg-[#128C7E] transition-all inline-flex items-center justify-center gap-2 text-sm"
                >
                  Buka WhatsApp <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="sm:w-28 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all active:scale-[0.98] text-sm"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
