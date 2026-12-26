"use client";

import { useState, useEffect } from 'react';
import { QrCode, Download, Share2, Copy, Check, FileText, Tag, Trash2 } from 'lucide-react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useProductStore } from '../../../store/useProductStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { createClient } from '../../../lib/supabase/client';
import { getSiteUrl, isMockMode } from '../../../lib/env';
import { QRCodeCanvas } from 'qrcode.react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function MarketingPage() {
  const { user } = useAuthStore();
  const { settings } = useSettingsStore();
  const { products, setProducts } = useProductStore();
  const { showToast, askConfirm } = useFeedbackStore();
  const supabase = createClient();
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Promo Management State
  const [promoCodes, setPromoCodes] = useState<any[]>([]);
  const [loadingPromos, setLoadingPromos] = useState(true);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState('percentage');
  const [newPromoValue, setNewPromoValue] = useState('');
  const [newPromoMin, setNewPromoMin] = useState('');
  const [savingPromo, setSavingPromo] = useState(false);

  useEffect(() => {
    setMounted(true);
    const fetchProductsAndPromos = async () => {
      if (!user?.store_id || isMockMode()) {
        setLoadingPromos(false);
        return;
      }
      
      const { data: productsData } = await supabase
        .from('products')
        .select('*')
        .eq('store_id', user.store_id)
        .eq('is_active', true);
      if (productsData) setProducts(productsData);

      const { data: promosData } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('store_id', user.store_id)
        .order('created_at', { ascending: false });
      if (promosData) setPromoCodes(promosData);
      setLoadingPromos(false);
    };
    fetchProductsAndPromos();
  }, [user?.store_id, supabase, setProducts]);

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode || !newPromoValue) return;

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
        const mockPromo = {
          id: `mock-promo-${Date.now()}`,
          store_id: user?.store_id || 'mock-store',
          code: newPromoCode.toUpperCase().replace(/\s+/g, ''),
          discount_type: newPromoType,
          discount_value: parsedValue,
          min_order_amount: parsedMin,
          is_active: true,
        };
        setPromoCodes([mockPromo, ...promoCodes]);
        setNewPromoCode('');
        setNewPromoValue('');
        setNewPromoMin('');
        showToast('Kode promo berhasil ditambahkan!', 'success');
        return;
      }

      const { data, error } = await supabase
        .from('promo_codes')
        .insert([{
          store_id: user!.store_id,
          code: newPromoCode.toUpperCase().replace(/\s+/g, ''),
          discount_type: newPromoType,
          discount_value: parsedValue,
          min_order_amount: parsedMin,
          is_active: true
        }])
        .select()
        .single();
        
      if (error) throw error;
      
      setPromoCodes([data, ...promoCodes]);
      setNewPromoCode('');
      setNewPromoValue('');
      setNewPromoMin('');
      showToast('Kode promo berhasil ditambahkan!', 'success');
    } catch (error: any) {
      showToast('Gagal menambah kode promo. Pastikan kode unik dan belum pernah dipakai.', 'error');
    } finally {
      setSavingPromo(false);
    }
  };

  const handleDeletePromo = async (id: string) => {
    const confirmed = await askConfirm({
      title: 'Hapus Kode Promo?',
      message: 'Kode promo ini tidak akan bisa digunakan lagi oleh pembeli.',
      confirmText: 'Hapus',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      if (!isMockMode()) {
        const { error } = await supabase.from('promo_codes').delete().eq('id', id);
        if (error) throw error;
      }
      setPromoCodes(promoCodes.filter(p => p.id !== id));
      showToast('Kode promo dihapus.', 'info');
    } catch (error) {
      showToast('Gagal menghapus promo.', 'error');
    }
  };

  if (!mounted) return null;

  const storeProducts = user?.store_id
    ? products.filter((p) => p.store_id === user.store_id)
    : products;

  const storeUrl = `${getSiteUrl()}/${settings.storeSlug}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    showToast('Link toko berhasil disalin!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPromo = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedPromoCode(code);
    showToast(`Kode promo ${code} disalin!`, 'success');
    setTimeout(() => setCopiedPromoCode(null), 2000);
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const doc = new jsPDF();
      
      // Helper to load image as Base64
      const getBase64Image = (url: string): Promise<string> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.setAttribute('crossOrigin', 'anonymous');
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/png'));
          };
          img.onerror = () => reject('Failed to load image');
          img.src = url;
        });
      };

      // Try to load logo
      let logoBase64 = "";
      if (settings.logoUrl) {
        try {
          logoBase64 = await getBase64Image(settings.logoUrl);
        } catch (e) {
          console.warn("Could not load store logo for PDF", e);
        }
      }

      // PDF Design
      const primaryColor: [number, number, number] = [34, 197, 94]; // Primary Green
      
      // 1. Header with Logo
      if (logoBase64) {
        doc.addImage(logoBase64, 'PNG', 14, 15, 25, 25);
        doc.setFontSize(24);
        doc.setTextColor(33, 33, 33);
        doc.setFont('helvetica', 'bold');
        doc.text(settings.storeName, 45, 25);
      } else {
        doc.setFontSize(24);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setFont('helvetica', 'bold');
        doc.text(settings.storeName, 14, 25);
      }
      
      // 2. Clean Description (Wrapped)
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.setFont('helvetica', 'normal');
      const desc = settings.storeDescription || 'Katalog Produk Digital - Terima kasih telah berbelanja di toko kami.';
      const splitDesc = doc.splitTextToSize(desc, logoBase64 ? 140 : 180);
      let currentY = logoBase64 ? 32 : 32;
      doc.text(splitDesc, logoBase64 ? 45 : 14, currentY);
      
      // Calculate height of splitDesc to prevent overlapping
      // jsPDF units are in mm by default. Line height is usually around 1.15 * font size in points.
      // 1 point = 0.352778 mm
      const lineHeightMm = (10 * 1.2) * 0.352778; 
      const descHeight = splitDesc.length * lineHeightMm;
      currentY += descHeight + 2; 

      // 3. Store Link
      doc.setFontSize(9);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(`Link Toko: ${storeUrl}`, logoBase64 ? 45 : 14, currentY);
      
      currentY += 6;
      doc.setDrawColor(240);
      doc.line(14, currentY, 196, currentY);

      // Table
      const tableData = storeProducts.map((p, index) => [
        index + 1,
        p.name,
        p.category,
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(p.price),
        p.stock > 0 ? 'Tersedia' : 'Habis'
      ]);

      autoTable(doc, {
        startY: currentY + 7,
        head: [['No', 'Nama Produk', 'Kategori', 'Harga', 'Status']],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 253, 247] },
        styles: { fontSize: 9, cellPadding: 4 },
        margin: { top: 55 },
      });

      // Footer
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Dicetak via TokoWA - ${new Date().toLocaleDateString('id-ID')}`, 14, 285);
        doc.text(`Halaman ${i} dari ${pageCount}`, 180, 285);
      }

      doc.save(`Katalog-${settings.storeSlug}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      showToast('Gagal membuat PDF. Silakan coba lagi.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const downloadQR = () => {
    const qrCanvas = document.getElementById('store-qr') as HTMLCanvasElement;
    if (!qrCanvas) return;
    
    // Create a larger canvas with white padding for better print quality
    const exportCanvas = document.createElement('canvas');
    const ctx = exportCanvas.getContext('2d');
    exportCanvas.width = 1000;
    exportCanvas.height = 1000;
    
    if (ctx) {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      ctx.drawImage(qrCanvas, 50, 50, 900, 900);
      const pngFile = exportCanvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `QR-${settings.storeSlug}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    }
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Alat Pemasaran & QR</h1>
        <p className="text-sm text-gray-500 mt-1">Gunakan alat ini untuk mempromosikan toko Anda secara offline maupun online.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* QR Code Section */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 flex flex-col items-center text-center">
          <div className="bg-primary-50 p-4 rounded-2xl mb-6">
            <QrCode className="w-8 h-8 text-primary-600" />
          </div>
          <h2 className="text-xl font-extrabold text-gray-900 mb-2">QR Code Toko</h2>
          <p className="text-sm text-gray-500 mb-8 max-w-xs">Cetak QR Code ini dan pajang di toko fisik Anda agar pelanggan bisa langsung memesan lewat WhatsApp.</p>
          
          <div className="bg-white p-6 rounded-3xl border-4 border-primary-50 shadow-inner mb-8">
            <QRCodeCanvas 
              id="store-qr"
              value={storeUrl} 
              size={200} 
              level="H"
              includeMargin={false}
              imageSettings={{
                src: '/icons/icon-192.png',
                x: undefined,
                y: undefined,
                height: 48,
                width: 48,
                excavate: true,
              }}
            />
          </div>

          <div className="flex flex-col w-full gap-3">
            <button 
              onClick={downloadQR}
              className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white px-6 py-3.5 rounded-2xl font-bold hover:bg-primary-700 transition shadow-lg shadow-primary-500/20"
            >
              <Download className="w-5 h-5" />
              Download Gambar QR
            </button>
            <div className="flex gap-2">
              <button 
                onClick={handleCopy}
                className="flex-1 flex items-center justify-center gap-2 bg-white text-gray-700 px-3 py-3 rounded-2xl border border-gray-200 hover:bg-gray-50 transition shadow-sm font-bold text-xs sm:text-sm whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4 text-green-500 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                {copied ? 'Tersalin!' : 'Salin Link'}
              </button>
              <a 
                href={`https://wa.me/?text=${encodeURIComponent(`Halo! Yuk cek toko online saya di TokoWA: ${storeUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 bg-[#25D366] text-white px-3 py-3 rounded-2xl hover:bg-[#128C7E] transition shadow-md font-bold text-xs sm:text-sm whitespace-nowrap"
              >
                <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                Share ke WA
              </a>
            </div>
          </div>
        </div>

        {/* Catalog Export Section */}
        <div className="space-y-6 sm:space-y-8">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8">
            <div className="bg-primary-50 p-4 rounded-2xl mb-6 w-fit">
              <FileText className="w-8 h-8 text-primary-600" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900 mb-2">Export Katalog PDF</h2>
            <p className="text-sm text-gray-500 mb-6">Buat dokumen PDF berisi daftar produk, harga, dan link toko Anda. Cocok untuk dibagikan ke grup WhatsApp atau dicetak sebagai menu.</p>
            
            <div className="bg-gray-50 rounded-2xl p-4 mb-8 border border-gray-100">
               <div className="flex items-center justify-between text-xs font-bold text-gray-600 mb-2">
                 <span>Status Produk</span>
                 <span className="text-primary-600">{storeProducts.length} Produk Aktif</span>
               </div>
               <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                 <div className="bg-primary-500 h-full" style={{ width: '100%' }}></div>
               </div>
            </div>

            <button 
              onClick={handleExportPDF}
              disabled={exporting || storeProducts.length === 0}
              className="w-full flex items-center justify-center gap-2 bg-gray-900 text-white px-6 py-3.5 rounded-2xl font-bold hover:bg-black transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Menyiapkan PDF...
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  Download Katalog PDF
                </>
              )}
            </button>
          </div>

          {/* Social Media Tips Card */}
          <div className="bg-gradient-to-br from-emerald-700 via-primary-600 to-primary-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-primary-600/20">
             <div className="flex items-center gap-3 mb-4">
                <Share2 className="w-6 h-6 text-emerald-100" />
                <h3 className="text-lg font-extrabold">Tips Pemasaran TokoWA</h3>
             </div>
             <ul className="space-y-3 text-sm font-medium text-emerald-50">
                <li className="flex gap-2.5">
                   <div className="w-1.5 h-1.5 bg-white rounded-full mt-2 shrink-0"></div>
                   Pasang link toko di Bio Instagram, TikTok, dan Profil WhatsApp.
                </li>
                <li className="flex gap-2.5">
                   <div className="w-1.5 h-1.5 bg-white rounded-full mt-2 shrink-0"></div>
                   Tempel stiker QR Code pada kemasan paket agar pembeli mudah repeat order.
                </li>
                <li className="flex gap-2.5">
                   <div className="w-1.5 h-1.5 bg-white rounded-full mt-2 shrink-0"></div>
                   Bagikan katalog PDF secara rutin di Status WA dan grup pelanggan.
                </li>
             </ul>
          </div>
        </div>
      </div>

      {/* Promo Code Management Section */}
      <div className="mt-8 bg-white rounded-3xl shadow-sm border border-gray-100 p-5 sm:p-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 font-bold text-[11px] mb-2 border border-orange-100">
                <Tag className="w-3.5 h-3.5" /> Kupon Diskon
              </div>
              <h2 className="text-xl font-extrabold text-gray-900 mb-1.5">Manajemen Kode Promo</h2>
              <p className="text-sm text-gray-500">Buat kode diskon spesial untuk dibagikan ke WhatsApp pembeli agar transaksi makin ramai.</p>
            </div>

            <form onSubmit={handleSavePromo} className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Kode Promo</label>
                  <input 
                    type="text" 
                    required
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                    placeholder="Misal: HEMAT20" 
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold uppercase focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Tipe Diskon</label>
                  <select 
                    value={newPromoType}
                    onChange={(e) => setNewPromoType(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="percentage">Persentase (%)</option>
                    <option value="fixed">Nominal Rupiah (Rp)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Nilai Diskon</label>
                  <input 
                    type="number" 
                    required
                    min="1"
                    max={newPromoType === 'percentage' ? 100 : undefined}
                    value={newPromoValue}
                    onChange={(e) => setNewPromoValue(e.target.value)}
                    placeholder={newPromoType === 'percentage' ? "Cth: 20" : "Cth: 10000"} 
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Minimal Belanja (Opsional)</label>
                  <input 
                    type="number" 
                    min="0"
                    value={newPromoMin}
                    onChange={(e) => setNewPromoMin(e.target.value)}
                    placeholder="Contoh: 50000" 
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
              </div>
              <button 
                type="submit"
                disabled={savingPromo}
                className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm px-8 py-3 rounded-xl transition-colors disabled:opacity-50"
              >
                {savingPromo ? 'Menyimpan...' : 'Buat Kode Promo'}
              </button>
            </form>
          </div>

          <div className="flex-1">
            <h3 className="text-sm font-bold text-gray-900 mb-4">Daftar Promo Aktif</h3>
            {loadingPromos ? (
              <div className="animate-pulse space-y-3">
                <div className="h-16 bg-gray-100 rounded-xl w-full"></div>
                <div className="h-16 bg-gray-100 rounded-xl w-full"></div>
              </div>
            ) : promoCodes.length === 0 ? (
              <div className="bg-gray-50 border border-gray-100 border-dashed rounded-2xl p-8 text-center text-gray-500 text-sm">
                Belum ada kode promo yang dibuat.
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {promoCodes.map((promo) => (
                  <div key={promo.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between shadow-sm hover:border-primary-200 transition-colors">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-extrabold text-primary-700 bg-primary-50 px-2 py-0.5 rounded-md text-xs">{promo.code}</span>
                        {!promo.is_active && <span className="text-[10px] text-red-500 font-bold bg-red-50 px-1.5 rounded">Tidak Aktif</span>}
                      </div>
                      <p className="text-xs text-gray-600 font-medium">
                        Diskon: {promo.discount_type === 'percentage' ? `${promo.discount_value}%` : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(promo.discount_value)}
                        {promo.min_order_amount > 0 && ` • Min: Rp${promo.min_order_amount.toLocaleString('id-ID')}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyPromo(promo.code)}
                        aria-label={`Salin kode promo ${promo.code}`}
                        title="Salin Kode Promo"
                        className="text-gray-500 hover:text-primary-600 hover:bg-primary-50 p-2 rounded-lg transition-colors"
                      >
                        {copiedPromoCode === promo.code ? <Check className="w-4 h-4 text-primary-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePromo(promo.id)}
                        aria-label={`Hapus kode promo ${promo.code}`}
                        title="Hapus Kode Promo"
                        className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
