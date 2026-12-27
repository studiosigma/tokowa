"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  QrCode,
  Download,
  Copy,
  Check,
  FileText,
  Tag,
  Trash2,
  ExternalLink,
  MessageCircle,
  Sparkles,
  Power,
  Send,
  Printer,
  Package,
  LayoutGrid,
  TableProperties,
  Eye,
  X,
  UtensilsCrossed,
  Settings,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useProductStore } from '../../../store/useProductStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { createClient } from '../../../lib/supabase/client';
import { getSiteUrl, isMockMode } from '../../../lib/env';
import { buildCatalogPdfDocument, type CatalogLayoutMode } from '../../../lib/catalogPdf';
import { buildTableQrPdfDocument } from '../../../lib/tableQrPdf';

interface PromoCodeRecord {
  id: string;
  store_id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  is_active: boolean;
  created_at?: string;
}

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount || 0);

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const wrapCanvasText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
};

export default function MarketingPage() {
  const { user } = useAuthStore();
  const { settings, updateSettings } = useSettingsStore();
  const { products, setProducts } = useProductStore();
  const { showToast, askConfirm } = useFeedbackStore();
  const supabase = createClient();

  const [mounted, setMounted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);
  const [copiedCaptionId, setCopiedCaptionId] = useState<string | null>(null);
  const [activeCaptionTab, setActiveCaptionTab] = useState<'status' | 'broadcast' | 'bio'>('status');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState('');
  const [pdfLayout, setPdfLayout] = useState<CatalogLayoutMode>('cards');
  const [pdfCategory, setPdfCategory] = useState<string>('ALL');
  const [pdfInStockOnly, setPdfInStockOnly] = useState(false);
  const [pdfIncludeImages, setPdfIncludeImages] = useState(true);
  const [pdfIncludeQr, setPdfIncludeQr] = useState(true);
  const [pdfIncludePromo, setPdfIncludePromo] = useState(true);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewMeta, setPreviewMeta] = useState<{
    title: string;
    subtitle: string;
    fileName: string;
  }>({
    title: 'Pratinjau Dokumen PDF',
    subtitle: '',
    fileName: 'Katalog-TokoWA.pdf',
  });

  // Table QR batch generator state
  const [tableStart, setTableStart] = useState(1);
  const [tableEnd, setTableEnd] = useState(Math.min(60, settings.tableCount || 10));
  const [customTableTags, setCustomTableTags] = useState('');
  const [cardsPerPage, setCardsPerPage] = useState<4 | 6>(4);
  const [exportingTablePdf, setExportingTablePdf] = useState(false);
  const [togglingTableMode, setTogglingTableMode] = useState(false);

  // Promo management state
  const [promoCodes, setPromoCodes] = useState<PromoCodeRecord[]>([]);
  const [loadingPromos, setLoadingPromos] = useState(true);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percentage' | 'fixed'>('percentage');
  const [newPromoValue, setNewPromoValue] = useState('');
  const [newPromoMin, setNewPromoMin] = useState('');
  const [savingPromo, setSavingPromo] = useState(false);
  const [togglingPromoId, setTogglingPromoId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);

    const fetchProductsAndPromos = async () => {
      if (!user?.store_id || isMockMode()) {
        if (isMockMode()) {
          setPromoCodes([
            {
              id: 'mock-promo-1',
              store_id: 'mock-store',
              code: 'HEMAT15',
              discount_type: 'percentage',
              discount_value: 15,
              min_order_amount: 50000,
              is_active: true,
            },
          ]);
        }
        setLoadingPromos(false);
        return;
      }

      const [productsRes, promosRes] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .eq('store_id', user.store_id)
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabase
          .from('promo_codes')
          .select('*')
          .eq('store_id', user.store_id)
          .order('created_at', { ascending: false }),
      ]);

      if (productsRes.data) setProducts(productsRes.data);
      if (promosRes.data) setPromoCodes(promosRes.data as PromoCodeRecord[]);
      setLoadingPromos(false);
    };

    fetchProductsAndPromos();
  }, [user?.store_id, supabase, setProducts]);

  const storeProducts = useMemo(() => {
    const list = user?.store_id
      ? products.filter((p) => p.store_id === user.store_id && p.is_active !== false)
      : products.filter((p) => p.is_active !== false);
    return list;
  }, [products, user?.store_id]);

  const flashSaleCount = useMemo(() => {
    const now = Date.now();
    return storeProducts.filter(
      (p) => p.discount_price && p.discount_until && new Date(p.discount_until).getTime() > now
    ).length;
  }, [storeProducts]);

  const activePromos = useMemo(
    () => promoCodes.filter((p) => p.is_active),
    [promoCodes]
  );

  const primaryPromo = activePromos[0] || null;

  const catalogCategories = useMemo(() => {
    const unique = new Set<string>();
    for (const product of storeProducts) {
      unique.add((product.category || 'Umum').trim() || 'Umum');
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'id'));
  }, [storeProducts]);

  const pdfFilteredProducts = useMemo(() => {
    return storeProducts.filter((p) => {
      const cat = (p.category || 'Umum').trim() || 'Umum';
      if (pdfCategory !== 'ALL' && cat !== pdfCategory) return false;
      if (pdfInStockOnly && p.stock <= 0) return false;
      return true;
    });
  }, [storeProducts, pdfCategory, pdfInStockOnly]);

  useEffect(() => {
    if (settings.tableCount) {
      setTableEnd(Math.min(60, settings.tableCount));
    }
  }, [settings.tableCount]);

  useEffect(() => {
    return () => {
      if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
    };
  }, [previewPdfUrl]);

  const storeUrl = `${getSiteUrl()}/${settings.storeSlug}`;

  const markLinkShared = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('tokowa-shared-link', '1');
    }
  };

  const handleCopyStoreUrl = () => {
    navigator.clipboard.writeText(storeUrl);
    markLinkShared();
    setCopiedLink(true);
    showToast('Link etalase toko disalin! Siap dipasang di bio sosmed atau chat WA.', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyPromo = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedPromoCode(code);
    showToast(`Kode promo ${code} disalin!`, 'success');
    setTimeout(() => setCopiedPromoCode(null), 2000);
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newPromoCode.toUpperCase().replace(/\s+/g, '');
    if (!cleanCode || !newPromoValue) return;

    const parsedValue = Number(newPromoValue);
    const parsedMin = Number(newPromoMin) || 0;
    if (parsedValue <= 0) {
      showToast('Nilai diskon harus lebih besar dari 0.', 'warning');
      return;
    }
    if (newPromoType === 'percentage' && parsedValue > 100) {
      showToast('Diskon persentase maksimal 100%.', 'warning');
      return;
    }
    if (parsedMin < 0) {
      showToast('Minimal belanja tidak boleh negatif.', 'warning');
      return;
    }
    if (!user?.store_id && !isMockMode()) return;

    setSavingPromo(true);
    try {
      if (isMockMode()) {
        const mockPromo: PromoCodeRecord = {
          id: `mock-promo-${Date.now()}`,
          store_id: user?.store_id || 'mock-store',
          code: cleanCode,
          discount_type: newPromoType,
          discount_value: parsedValue,
          min_order_amount: parsedMin,
          is_active: true,
        };
        setPromoCodes((prev) => [mockPromo, ...prev]);
        setNewPromoCode('');
        setNewPromoValue('');
        setNewPromoMin('');
        showToast('Kode promo berhasil ditambahkan!', 'success');
        return;
      }

      const { data, error } = await supabase
        .from('promo_codes')
        .insert([
          {
            store_id: user!.store_id,
            code: cleanCode,
            discount_type: newPromoType,
            discount_value: parsedValue,
            min_order_amount: parsedMin,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      setPromoCodes((prev) => [data as PromoCodeRecord, ...prev]);
      setNewPromoCode('');
      setNewPromoValue('');
      setNewPromoMin('');
      showToast(`Kode promo ${cleanCode} aktif dan siap dipakai pembeli!`, 'success');
    } catch {
      showToast('Gagal menambah kode promo. Pastikan kode unik dan belum pernah dipakai.', 'error');
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromoActive = async (promo: PromoCodeRecord) => {
    setTogglingPromoId(promo.id);
    const nextState = !promo.is_active;

    try {
      if (!isMockMode()) {
        const { error } = await supabase
          .from('promo_codes')
          .update({ is_active: nextState })
          .eq('id', promo.id);
        if (error) throw error;
      }

      setPromoCodes((prev) =>
        prev.map((item) => (item.id === promo.id ? { ...item, is_active: nextState } : item))
      );
      showToast(
        `Promo ${promo.code} ${nextState ? 'diaktifkan kembali' : 'dijeda sementara'}.`,
        'success'
      );
    } catch {
      showToast('Gagal mengubah status promo.', 'error');
    } finally {
      setTogglingPromoId(null);
    }
  };

  const handleDeletePromo = async (promo: PromoCodeRecord) => {
    const confirmed = await askConfirm({
      title: `Hapus Kode Promo "${promo.code}"?`,
      message: 'Kode promo ini tidak akan bisa digunakan lagi oleh pembeli di halaman checkout.',
      confirmText: 'Hapus Promo',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      if (!isMockMode()) {
        const { error } = await supabase.from('promo_codes').delete().eq('id', promo.id);
        if (error) throw error;
      }
      setPromoCodes((prev) => prev.filter((p) => p.id !== promo.id));
      showToast(`Kode promo ${promo.code} dihapus.`, 'info');
    } catch {
      showToast('Gagal menghapus kode promo.', 'error');
    }
  };

  const downloadPlainQR = () => {
    const qrCanvas = document.getElementById('store-qr') as HTMLCanvasElement | null;
    if (!qrCanvas) return;

    const exportCanvas = document.createElement('canvas');
    const ctx = exportCanvas.getContext('2d');
    exportCanvas.width = 1000;
    exportCanvas.height = 1000;
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(qrCanvas, 70, 70, 860, 860);

    const link = document.createElement('a');
    link.download = `QR-Polos-${settings.storeSlug}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    showToast('Gambar QR Code polos berhasil diunduh.', 'success');
  };

  const downloadPrintableQRCard = () => {
    const qrCanvas = document.getElementById('store-qr') as HTMLCanvasElement | null;
    if (!qrCanvas) return;

    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = 1080;
    cardCanvas.height = 1440;
    const ctx = cardCanvas.getContext('2d');
    if (!ctx) return;

    // White card background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cardCanvas.width, cardCanvas.height);

    // Top TokoWA brand header
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, cardCanvas.width, 240);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px sans-serif';
    const titleLines = wrapCanvasText(ctx, settings.storeName || 'TokoWA', 920).slice(0, 2);
    const startY = titleLines.length > 1 ? 105 : 132;
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, cardCanvas.width / 2, startY + idx * 64);
    });

    // Subheadline
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('Pesan Mudah Tanpa Antre', cardCanvas.width / 2, 345);

    ctx.fillStyle = '#4b5563';
    ctx.font = '30px sans-serif';
    ctx.fillText('Scan QR di bawah untuk lihat katalog & order ke WhatsApp', cardCanvas.width / 2, 405);

    // QR frame
    ctx.strokeStyle = '#dcfce7';
    ctx.lineWidth = 12;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, 190, 470, 700, 700, 48);
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(qrCanvas, 240, 520, 600, 600);

    // Bottom link badge
    ctx.fillStyle = '#f0fdf4';
    drawRoundedRect(ctx, 120, 1230, 840, 100, 28);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 30px sans-serif';
    const shortUrl = storeUrl.replace(/^https?:\/\//, '');
    ctx.fillText(shortUrl, cardCanvas.width / 2, 1292);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '24px sans-serif';
    ctx.fillText('Katalog Online UMKM • TokoWA', cardCanvas.width / 2, 1388);

    const link = document.createElement('a');
    link.download = `Kartu-QR-${settings.storeSlug}.png`;
    link.href = cardCanvas.toDataURL('image/png');
    link.click();
    showToast('Kartu QR siap cetak berhasil diunduh!', 'success');
  };

  const generateCatalogPdf = async (mode: 'download' | 'preview') => {
    if (pdfFilteredProducts.length === 0) {
      showToast('Tidak ada produk yang cocok dengan filter export PDF.', 'warning');
      return;
    }

    setExportingPdf(true);
    setPdfProgress('Menyiapkan dokumen katalog...');

    try {
      const qrCanvas = document.getElementById('store-qr') as HTMLCanvasElement | null;
      const qrDataUrl = pdfIncludeQr && qrCanvas ? qrCanvas.toDataURL('image/png') : undefined;

      const doc = await buildCatalogPdfDocument({
        storeName: settings.storeName,
        storeSlug: settings.storeSlug,
        storeDescription: settings.storeDescription,
        whatsappNumber: settings.whatsappNumber,
        logoUrl: settings.logoUrl,
        storeUrl,
        products: pdfFilteredProducts,
        layoutMode: pdfLayout,
        includeImages: pdfIncludeImages,
        includeQr: pdfIncludeQr,
        qrDataUrl,
        promoBanner: pdfIncludePromo && primaryPromo ? primaryPromo : null,
        onProgress: setPdfProgress,
      });

      const fileName = `Katalog-${settings.storeSlug}${
        pdfCategory !== 'ALL' ? `-${pdfCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : ''
      }.pdf`;

      if (mode === 'preview') {
        if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
        const blobUrl = URL.createObjectURL(doc.output('blob'));
        setPreviewMeta({
          title: `Pratinjau Katalog PDF (${pdfFilteredProducts.length} Produk)`,
          subtitle: pdfLayout === 'cards' ? 'Mode Kartu Foto' : 'Mode Tabel Daftar Harga',
          fileName,
        });
        setPreviewPdfUrl(blobUrl);
        showToast('Pratinjau PDF siap!', 'success');
      } else {
        doc.save(fileName);
        showToast(`Katalog PDF (${pdfFilteredProducts.length} produk) berhasil diunduh!`, 'success');
      }
    } catch {
      showToast('Gagal membuat PDF. Silakan coba lagi.', 'error');
    } finally {
      setExportingPdf(false);
      setPdfProgress('');
    }
  };

  const generatedTableCards = useMemo(() => {
    const start = Math.max(1, Math.min(200, Number(tableStart) || 1));
    const end = Math.max(start, Math.min(start + 59, Number(tableEnd) || start));
    const list: Array<{ code: string; label: string; url: string }> = [];

    for (let num = start; num <= end; num++) {
      const code = num < 10 ? `0${num}` : String(num);
      list.push({
        code,
        label: `Meja ${code}`,
        url: `${storeUrl}?meja=${encodeURIComponent(code)}`,
      });
    }

    const extras = customTableTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const tag of extras) {
      if (list.length >= 60) break;
      list.push({
        code: tag,
        label: tag,
        url: `${storeUrl}?meja=${encodeURIComponent(tag)}`,
      });
    }

    return list;
  }, [tableStart, tableEnd, customTableTags, storeUrl]);

  const handleToggleTableOrdering = async () => {
    const nextEnabled = !settings.tableOrderingEnabled;
    setTogglingTableMode(true);
    try {
      if (!isMockMode() && user?.store_id) {
        const { error } = await supabase
          .from('stores')
          .update({ table_ordering_enabled: nextEnabled })
          .eq('id', user.store_id);
        if (error) throw error;
      }
      updateSettings({ tableOrderingEnabled: nextEnabled });
      showToast(
        nextEnabled
          ? 'Fitur Order Meja diaktifkan! Anda bisa langsung mencetak QR meja di bawah.'
          : 'Fitur Order Meja dinonaktifkan. Etalase kembali ke mode toko online standar.',
        'success'
      );
    } catch {
      showToast('Gagal mengubah pengaturan mode order meja.', 'error');
    } finally {
      setTogglingTableMode(false);
    }
  };

  const generateTableQrPdf = async (mode: 'download' | 'preview') => {
    if (generatedTableCards.length === 0) {
      showToast('Tentukan minimal 1 nomor meja terlebih dahulu.', 'warning');
      return;
    }

    setExportingTablePdf(true);
    try {
      const cardPayload = generatedTableCards
        .map((item, idx) => {
          const canvas = document.getElementById(`table-qr-${idx}`) as HTMLCanvasElement | null;
          if (!canvas) return null;
          return {
            ...item,
            qrDataUrl: canvas.toDataURL('image/png'),
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item));

      if (cardPayload.length === 0) {
        throw new Error('QR belum siap dicetak.');
      }

      const doc = await buildTableQrPdfDocument({
        storeName: settings.storeName,
        logoUrl: settings.logoUrl,
        cards: cardPayload,
        cardsPerPage,
      });

      const fileName = `QR-Meja-${settings.storeSlug}.pdf`;
      if (mode === 'preview') {
        if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
        const blobUrl = URL.createObjectURL(doc.output('blob'));
        setPreviewMeta({
          title: `Pratinjau Kartu QR Meja (${cardPayload.length} Kartu)`,
          subtitle: `${cardsPerPage} kartu per halaman A4 • Siap potong`,
          fileName,
        });
        setPreviewPdfUrl(blobUrl);
        showToast('Pratinjau PDF Kartu QR Meja siap!', 'success');
      } else {
        doc.save(fileName);
        showToast(`PDF Kartu QR (${cardPayload.length} meja) berhasil diunduh!`, 'success');
      }
    } catch {
      showToast('Gagal membuat PDF Kartu QR Meja. Coba lagi.', 'error');
    } finally {
      setExportingTablePdf(false);
    }
  };

  const captionTemplates = useMemo(() => {
    const promoSnippet = primaryPromo
      ? `\n\nGunakan kode promo *${primaryPromo.code}* untuk dapat diskon ${
          primaryPromo.discount_type === 'percentage'
            ? `${primaryPromo.discount_value}%`
            : formatRupiah(primaryPromo.discount_value)
        }${primaryPromo.min_order_amount > 0 ? ` (min. belanja ${formatRupiah(primaryPromo.min_order_amount)})` : ''}!`
      : '';

    return {
      status: {
        label: 'Status WA Harian',
        text: `Halo pelanggan setia *${settings.storeName}*! \n\nHari ini kami buka seperti biasa dengan ${storeProducts.length} pilihan produk siap kirim. Cek harga & estimasi ongkir langsung dari link ini ya:\n${storeUrl}${promoSnippet}\n\nOrder langsung masuk ke WhatsApp kami tanpa perlu install aplikasi.`,
      },
      broadcast: {
        label: 'Broadcast Pembeli',
        text: `Permisi Kak, mau info katalog terbaru dari *${settings.storeName}* sudah bisa dilihat lengkap dengan foto dan stok real-time di link berikut:\n\n${storeUrl}${promoSnippet}\n\nTinggal pilih barang lalu klik Checkout WA, pesanan langsung kami proses. Terima kasih!`,
      },
      bio: {
        label: 'Bio IG / TikTok',
        text: `Katalog resmi ${settings.storeName}\nLihat harga & estimasi ongkir langsung via link ini:\n${storeUrl}${
          primaryPromo ? `\nKode Promo: ${primaryPromo.code}` : ''
        }`,
      },
    };
  }, [settings.storeName, storeProducts.length, storeUrl, primaryPromo]);

  const activeCaption = captionTemplates[activeCaptionTab];

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(activeCaption.text);
    markLinkShared();
    setCopiedCaptionId(activeCaptionTab);
    showToast(`Teks "${activeCaption.label}" disalin! Tinggal tempel di WA atau sosmed.`, 'success');
    setTimeout(() => setCopiedCaptionId(null), 2000);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header matching Dashboard Pages */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
              Marketing, QR &amp; Kupon Promo
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-black bg-primary-50 text-primary-700 border border-primary-100">
              {activePromos.length} Promo Aktif
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Unduh kartu QR kasir, cetak katalog PDF, salin teks promosi WhatsApp, dan kelola kode kupon diskon toko Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyStoreUrl}
            className="flex items-center gap-1.5 px-4 py-2 bg-gray-900 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-gray-800 transition-colors shadow-sm whitespace-nowrap"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-green-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            {copiedLink ? 'Link Disalin!' : 'Salin Link Toko'}
          </button>
          <Link
            href={`/${settings.storeSlug}`}
            target="_blank"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors shadow-sm whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            Lihat Toko
          </Link>
        </div>
      </div>

      {/* Compact Quick Link & Status Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Link Etalase Anda
            </p>
            <p className="text-sm font-extrabold text-primary-700 truncate mt-1">
              {storeUrl.replace(/^https?:\/\//, '')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyStoreUrl}
            className="p-2.5 rounded-xl bg-primary-50 text-primary-600 hover:bg-primary-100 transition-colors shrink-0"
            title="Salin tautan etalase"
          >
            {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Produk di Katalog
            </p>
            <p className="text-sm font-extrabold text-gray-900 mt-0.5">
              {storeProducts.length} Produk Aktif
              {flashSaleCount > 0 ? ` • ${flashSaleCount} Flash Sale` : ''}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Status Kupon Diskon
            </p>
            <p className="text-sm font-extrabold text-gray-900 mt-0.5">
              {activePromos.length} Aktif{' '}
              <span className="text-gray-400 font-bold">({promoCodes.length} total dibuat)</span>
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Toolkit: QR Studio + PDF & WA Captions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: QR Studio */}
        <div className="lg:col-span-5 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
            <QrCode className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-gray-900">QR Code &amp; Kartu Kasir</h2>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1 mb-6 max-w-xs">
            Tempel di meja kasir, spanduk, atau sisipkan dalam kemasan agar pembeli mudah repeat order.
          </p>

          <div className="bg-white p-5 rounded-3xl border-2 border-primary-100 shadow-sm mb-6">
            <QRCodeCanvas
              id="store-qr"
              value={storeUrl}
              size={196}
              level="H"
              includeMargin={false}
              imageSettings={{
                src: '/icons/icon-192.png',
                x: undefined,
                y: undefined,
                height: 44,
                width: 44,
                excavate: true,
              }}
            />
            <p className="text-[11px] font-extrabold text-gray-500 mt-3 truncate max-w-[196px]">
              /{settings.storeSlug}
            </p>
          </div>

          <div className="w-full space-y-2.5">
            <button
              type="button"
              onClick={downloadPrintableQRCard}
              className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white px-5 py-3 rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20"
            >
              <Printer className="w-4 h-4" />
              Download Kartu QR Siap Cetak
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={downloadPlainQR}
                className="flex items-center justify-center gap-1.5 bg-gray-50 border border-gray-200 text-gray-700 px-3 py-2.5 rounded-xl font-bold text-xs hover:bg-gray-100 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                QR Polos
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Halo! Yuk lihat katalog & pesan langsung lewat WhatsApp di ${settings.storeName}: ${storeUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={markLinkShared}
                className="flex items-center justify-center gap-1.5 bg-[#25D366] text-white px-3 py-2.5 rounded-xl font-bold text-xs hover:bg-[#16A34A] transition-colors shadow-sm"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Bagikan WA
              </a>
            </div>
          </div>
        </div>

        {/* Right: PDF Export + Ready-to-copy WA Captions */}
        <div className="lg:col-span-7 space-y-6 flex flex-col">
          {/* PDF Catalog Export */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-gray-900">Export Katalog PDF</h2>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-100">
                      {pdfFilteredProducts.length} produk siap ekspor
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
                    Pilih tampilan brosur bergambar atau tabel daftar harga dengan link &amp; QR order WhatsApp.
                  </p>
                </div>
              </div>
            </div>

            {/* Layout Mode + Category Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  Tampilan Katalog
                </label>
                <div className="grid grid-cols-2 bg-gray-100 rounded-xl p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setPdfLayout('cards')}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-all ${
                      pdfLayout === 'cards'
                        ? 'bg-white text-primary-700 shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Kartu Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfLayout('table')}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-all ${
                      pdfLayout === 'table'
                        ? 'bg-white text-primary-700 shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <TableProperties className="w-3.5 h-3.5" />
                    Tabel Harga
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  Filter Kategori Produk
                </label>
                <select
                  value={pdfCategory}
                  onChange={(e) => setPdfCategory(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-gray-800 outline-none focus:bg-white focus:border-primary-500"
                >
                  <option value="ALL">Semua Kategori ({storeProducts.length})</option>
                  {catalogCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat} (
                      {
                        storeProducts.filter(
                          (p) => ((p.category || 'Umum').trim() || 'Umum') === cat
                        ).length
                      }
                      )
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Export Options Checkboxes */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pdfInStockOnly}
                  onChange={(e) => setPdfInStockOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-gray-300"
                />
                Sembunyikan stok habis
              </label>

              {pdfLayout === 'cards' && (
                <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pdfIncludeImages}
                    onChange={(e) => setPdfIncludeImages(e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  Sertakan foto produk
                </label>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pdfIncludeQr}
                  onChange={(e) => setPdfIncludeQr(e.target.checked)}
                  className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-gray-300"
                />
                QR Scan Order
              </label>

              {primaryPromo && (
                <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pdfIncludePromo}
                    onChange={(e) => setPdfIncludePromo(e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  Info kupon {primaryPromo.code}
                </label>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => generateCatalogPdf('preview')}
                disabled={exportingPdf || pdfFilteredProducts.length === 0}
                className="inline-flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                Pratinjau PDF
              </button>

              <button
                type="button"
                onClick={() => generateCatalogPdf('download')}
                disabled={exportingPdf || pdfFilteredProducts.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm hover:bg-black transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {exportingPdf ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {pdfProgress || 'Menyiapkan PDF...'}
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Unduh Katalog PDF ({pdfFilteredProducts.length})
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dynamic Ready-to-Use Promotional Captions */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-gray-900 leading-tight">
                      Teks Promosi Siap Pakai
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Otomatis memuat nama toko, link, dan promo aktif Anda.
                    </p>
                  </div>
                </div>

                <div className="flex bg-gray-100 rounded-xl p-1 shrink-0 overflow-x-auto">
                  {(['status', 'broadcast', 'bio'] as const).map((tabKey) => (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setActiveCaptionTab(tabKey)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                        activeCaptionTab === tabKey
                          ? 'bg-white text-primary-700 shadow-sm'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      {captionTemplates[tabKey].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs sm:text-sm text-gray-700 font-medium whitespace-pre-wrap leading-relaxed min-h-[150px]">
                {activeCaption.text}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              <button
                type="button"
                onClick={handleCopyCaption}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm"
              >
                {copiedCaptionId === activeCaptionTab ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copiedCaptionId === activeCaptionTab ? 'Teks Tersalin!' : 'Salin Teks Promosi'}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(activeCaption.text)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={markLinkShared}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#25D366] hover:bg-[#16A34A] text-white rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
                Kirim ke WA
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Table QR Self-Order Studio (Kuliner / Kasir) */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-gray-100">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                settings.tableOrderingEnabled
                  ? 'bg-primary-50 text-primary-600'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
                  Cetak Kartu QR Meja (Self-Order Kuliner)
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    settings.tableOrderingEnabled
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {settings.tableOrderingEnabled ? 'Mode Meja Aktif' : 'Mode Meja Nonaktif'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1 max-w-2xl">
                Cocok untuk warung, kafe, dan restoran. Pelanggan scan QR di meja lalu memesan langsung lewat HP—nomor meja otomatis tercantum di WhatsApp kasir tanpa alamat pengiriman.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTableOrdering}
              disabled={togglingTableMode}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm disabled:opacity-60 ${
                settings.tableOrderingEnabled
                  ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
                  : 'bg-primary-600 text-white hover:bg-primary-700 shadow-primary-600/20'
              }`}
            >
              <Power className="w-4 h-4" />
              {togglingTableMode
                ? 'Menyimpan...'
                : settings.tableOrderingEnabled
                  ? 'Nonaktifkan Order Meja'
                  : 'Aktifkan Order Meja'}
            </button>
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors"
            >
              <Settings className="w-4 h-4" />
              Pengaturan
            </Link>
          </div>
        </div>

        {!settings.tableOrderingEnabled ? (
          <div className="mt-5 bg-gray-50 border border-gray-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-gray-600 font-medium leading-relaxed">
              Saat ini toko Anda menggunakan mode belanja online standar (pembeli mengisi alamat pengiriman). Aktifkan{' '}
              <strong className="text-gray-900">Order Meja</strong> jika ingin mencetak QR per meja sekaligus mengaktifkan pilihan{' '}
              <strong className="text-gray-900">Makan di Tempat</strong> di keranjang pelanggan.
            </p>
            <button
              type="button"
              onClick={handleToggleTableOrdering}
              disabled={togglingTableMode}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm"
            >
              <QrCode className="w-4 h-4" />
              Aktifkan &amp; Buat QR Meja
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Range & Cut Settings */}
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Dari Meja Nomor
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={tableStart}
                    onChange={(e) => setTableStart(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-extrabold text-gray-900 outline-none focus:bg-white focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Sampai Meja Nomor
                  </label>
                  <input
                    type="number"
                    min={tableStart}
                    max={tableStart + 59}
                    value={tableEnd}
                    onChange={(e) =>
                      setTableEnd(Math.max(tableStart, Math.min(tableStart + 59, Number(e.target.value) || tableStart)))
                    }
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-extrabold text-gray-900 outline-none focus:bg-white focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Label Meja / Area Tambahan (Opsional, pisahkan koma)
                </label>
                <input
                  type="text"
                  value={customTableTags}
                  onChange={(e) => setCustomTableTags(e.target.value)}
                  placeholder="Contoh: VIP 1, Lesehan A, Takeaway"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none focus:bg-white focus:border-primary-500"
                />
                <p className="text-[11px] text-gray-400 font-medium mt-1">
                  Maksimal 60 kartu QR sekali cetak PDF A4 agar proses di HP tetap ringan.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Ukuran Kartu di Kertas A4
                </label>
                <div className="grid grid-cols-2 bg-gray-100 rounded-xl p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setCardsPerPage(4)}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                      cardsPerPage === 4
                        ? 'bg-white text-primary-700 shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    4 Kartu / A4 (Besar / Tent)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardsPerPage(6)}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                      cardsPerPage === 6
                        ? 'bg-white text-primary-700 shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    6 Kartu / A4 (Stiker Meja)
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => generateTableQrPdf('preview')}
                  disabled={exportingTablePdf || generatedTableCards.length === 0}
                  className="inline-flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm hover:border-primary-300 hover:text-primary-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  <Eye className="w-4 h-4" />
                  Pratinjau PDF Meja
                </button>
                <button
                  type="button"
                  onClick={() => generateTableQrPdf('download')}
                  disabled={exportingTablePdf || generatedTableCards.length === 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm shadow-primary-600/20 disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" />
                  {exportingTablePdf
                    ? 'Menyiapkan QR Meja...'
                    : `Unduh PDF (${generatedTableCards.length} Kartu Meja)`}
                </button>
              </div>
            </div>

            {/* Right: Live Mini Preview Cards + Offscreen Full Batch Canvases */}
            <div className="lg:col-span-6 bg-gray-50 border border-gray-100 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-extrabold text-gray-700">
                  Contoh Tampilan Kartu Siap Potong
                </p>
                <span className="text-[11px] font-bold text-primary-700 bg-primary-50 px-2.5 py-0.5 rounded-full">
                  Total: {generatedTableCards.length} kartu
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {generatedTableCards.slice(0, 3).map((card) => (
                  <div
                    key={card.code}
                    className="bg-white border border-dashed border-gray-300 rounded-2xl overflow-hidden text-center shadow-sm flex flex-col"
                  >
                    <div className="bg-primary-600 text-white px-2 py-1.5 text-[10px] font-extrabold truncate">
                      {settings.storeName}
                    </div>
                    <div className="p-2.5 flex flex-col items-center gap-2">
                      <span className="inline-block w-full bg-primary-50 border border-primary-100 text-primary-700 font-black text-xs py-1 rounded-lg uppercase">
                        {card.label}
                      </span>
                      <div className="p-1.5 bg-white border border-gray-100 rounded-xl">
                        <QRCodeCanvas
                          value={card.url}
                          size={86}
                          level="M"
                          includeMargin={false}
                        />
                      </div>
                      <p className="text-[9px] font-bold text-gray-500 leading-tight">
                        Scan untuk Lihat Menu &amp; Pesan
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-gray-500 font-medium mt-3">
                Link tujuan contoh:{' '}
                <code className="text-primary-700 font-bold bg-white px-1.5 py-0.5 rounded border border-gray-200 break-all">
                  {generatedTableCards[0]?.url}
                </code>
              </p>

              {/* Offscreen high-res QR canvases read synchronously during PDF export */}
              <div className="fixed -left-[9999px] top-0 pointer-events-none opacity-0" aria-hidden="true">
                {generatedTableCards.map((card, idx) => (
                  <QRCodeCanvas
                    key={`batch-${card.code}-${idx}`}
                    id={`table-qr-${idx}`}
                    value={card.url}
                    size={260}
                    level="H"
                    includeMargin={false}
                    imageSettings={{
                      src: '/icons/icon-192.png',
                      x: undefined,
                      y: undefined,
                      height: 52,
                      width: 52,
                      excavate: true,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Promo Code Management Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Create Promo */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 font-bold text-[11px] mb-2 border border-orange-100">
                <Tag className="w-3.5 h-3.5" /> Kupon Checkout WA
              </div>
              <h2 className="text-xl font-extrabold text-gray-900">Buat Kode Promo Baru</h2>
              <p className="text-sm text-gray-500 font-medium mt-1">
                Pembeli bisa memasukkan kode kupon ini di keranjang belanja sebelum mengirim pesanan ke WhatsApp.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-gray-400">Contoh cepat:</span>
              {[
                { code: 'HEMAT10', type: 'percentage' as const, val: '10', min: '50000' },
                { code: 'POTONG10RB', type: 'fixed' as const, val: '10000', min: '75000' },
                { code: 'JUMATBERKAH', type: 'percentage' as const, val: '15', min: '0' },
              ].map((preset) => (
                <button
                  key={preset.code}
                  type="button"
                  onClick={() => {
                    setNewPromoCode(preset.code);
                    setNewPromoType(preset.type);
                    setNewPromoValue(preset.val);
                    setNewPromoMin(preset.min);
                  }}
                  className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-primary-50 text-gray-600 hover:text-primary-700 transition-colors"
                >
                  {preset.code}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSavePromo}
              className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Kode Promo
                  </label>
                  <input
                    type="text"
                    required
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                    placeholder="Misal: HEMAT20"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-extrabold uppercase text-gray-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Tipe Potongan
                  </label>
                  <select
                    value={newPromoType}
                    onChange={(e) =>
                      setNewPromoType(e.target.value === 'fixed' ? 'fixed' : 'percentage')
                    }
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                  >
                    <option value="percentage">Persentase (%)</option>
                    <option value="fixed">Nominal Rupiah (Rp)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Nilai Diskon {newPromoType === 'percentage' ? '(%)' : '(Rp)'}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={newPromoType === 'percentage' ? 100 : undefined}
                    value={newPromoValue}
                    onChange={(e) => setNewPromoValue(e.target.value)}
                    placeholder={newPromoType === 'percentage' ? 'Cth: 20' : 'Cth: 10000'}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Minimal Belanja (Opsional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newPromoMin}
                    onChange={(e) => setNewPromoMin(e.target.value)}
                    placeholder="Kosongkan jika bebas"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-900 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>

              {newPromoCode && Number(newPromoValue) > 0 && (
                <div className="bg-primary-50/70 border border-primary-100 rounded-xl px-3.5 py-2 text-xs font-bold text-primary-800">
                  Ringkasan: Kupon <span className="font-black">{newPromoCode.replace(/\s+/g, '')}</span>{' '}
                  beri potongan{' '}
                  {newPromoType === 'percentage'
                    ? `${newPromoValue}%`
                    : formatRupiah(Number(newPromoValue))}
                  {Number(newPromoMin) > 0
                    ? ` dengan minimal belanja ${formatRupiah(Number(newPromoMin))}.`
                    : ' tanpa minimal belanja.'}
                </div>
              )}

              <button
                type="submit"
                disabled={savingPromo}
                className="w-full sm:w-auto bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm px-7 py-2.5 rounded-xl transition-colors shadow-sm shadow-primary-600/20 disabled:opacity-50"
              >
                {savingPromo ? 'Menyimpan...' : 'Simpan & Aktifkan Promo'}
              </button>
            </form>
          </div>

          {/* Promo List */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-extrabold text-gray-900">
                Daftar Kode Promo ({promoCodes.length})
              </h3>
              <span className="text-xs font-bold text-gray-400">
                Klik tombol power untuk jeda promo tanpa menghapus
              </span>
            </div>

            {loadingPromos ? (
              <div className="animate-pulse space-y-3">
                <div className="h-20 bg-gray-100 rounded-2xl w-full" />
                <div className="h-20 bg-gray-100 rounded-2xl w-full" />
              </div>
            ) : promoCodes.length === 0 ? (
              <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl p-10 text-center flex-1 flex flex-col items-center justify-center">
                <Tag className="w-8 h-8 text-gray-300 mb-2" />
                <p className="text-sm font-bold text-gray-600">Belum ada kode promo</p>
                <p className="text-xs text-gray-400 font-medium mt-1 max-w-xs">
                  Buat kode kupon pertama Anda lewat form di samping atau pilih salah satu contoh cepat.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {promoCodes.map((promo) => {
                  const promoShareText = `Halo! Gunakan kode promo *${promo.code}* saat belanja di *${settings.storeName}* untuk dapat diskon ${
                    promo.discount_type === 'percentage'
                      ? `${promo.discount_value}%`
                      : formatRupiah(promo.discount_value)
                  }${promo.min_order_amount > 0 ? ` (min. belanja ${formatRupiah(promo.min_order_amount)})` : ''}.\n\nPesan langsung di sini: ${storeUrl}`;

                  return (
                    <div
                      key={promo.id}
                      className={`rounded-2xl p-4 border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        promo.is_active
                          ? 'bg-white border-gray-200 shadow-sm hover:border-primary-200'
                          : 'bg-gray-50 border-gray-200 opacity-75'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`font-black px-2.5 py-0.5 rounded-lg text-xs ${
                              promo.is_active
                                ? 'text-primary-700 bg-primary-50 border border-primary-100'
                                : 'text-gray-600 bg-gray-200'
                            }`}
                          >
                            {promo.code}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              promo.is_active
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-200 text-gray-600'
                            }`}
                          >
                            {promo.is_active ? 'Aktif' : 'Dijeda'}
                          </span>
                        </div>

                        <p className="text-xs text-gray-600 font-semibold">
                          Diskon{' '}
                          <span className="text-gray-900 font-extrabold">
                            {promo.discount_type === 'percentage'
                              ? `${promo.discount_value}%`
                              : formatRupiah(promo.discount_value)}
                          </span>
                          {promo.min_order_amount > 0
                            ? ` • Min. belanja ${formatRupiah(promo.min_order_amount)}`
                            : ' • Tanpa minimal belanja'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePromoActive(promo)}
                          disabled={togglingPromoId === promo.id}
                          title={promo.is_active ? 'Jeda promo sementara' : 'Aktifkan kembali'}
                          className={`p-2 rounded-xl border transition-colors ${
                            promo.is_active
                              ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100'
                              : 'bg-white border-gray-200 text-gray-400 hover:text-primary-600'
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyPromo(promo.code)}
                          aria-label={`Salin kode promo ${promo.code}`}
                          title="Salin kode promo"
                          className="p-2 rounded-xl bg-gray-100 text-gray-600 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                        >
                          {copiedPromoCode === promo.code ? (
                            <Check className="w-4 h-4 text-primary-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(promoShareText)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={markLinkShared}
                          title="Bagikan promo ke WhatsApp"
                          className="p-2 rounded-xl bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white transition-colors"
                        >
                          <Send className="w-4 h-4" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDeletePromo(promo)}
                          aria-label={`Hapus kode promo ${promo.code}`}
                          title="Hapus kode promo"
                          className="p-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* PDF Preview Modal */}
      {previewPdfUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
            onClick={() => {
              URL.revokeObjectURL(previewPdfUrl);
              setPreviewPdfUrl(null);
            }}
          />
          <div className="relative bg-white border border-gray-100 rounded-3xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 bg-gray-50/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-primary-600 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-gray-900 truncate">
                    {previewMeta.title}
                  </h3>
                  {previewMeta.subtitle && (
                    <p className="text-xs text-gray-500 font-medium truncate">
                      {previewMeta.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 text-xs font-bold hover:border-primary-300 hover:text-primary-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Tab Baru
                </a>
                <a
                  href={previewPdfUrl}
                  download={previewMeta.fileName}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh PDF
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewPdfUrl);
                    setPreviewPdfUrl(null);
                  }}
                  className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-colors"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <iframe
              src={previewPdfUrl}
              title="Pratinjau Katalog PDF TokoWA"
              className="flex-1 w-full bg-gray-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
