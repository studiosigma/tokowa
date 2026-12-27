"use client";

import { useCartStore, getCartItemKey } from '../store/useCartStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useFeedbackStore } from '../store/useFeedbackStore';
import { useEffect, useState } from 'react';
import { createClient } from '../lib/supabase/client';
import { isMockMode, normalizeWhatsAppNumber } from '../lib/env';
import type { PublicStoreSummary } from '../lib/store/getStoreBySlug';
import { formatSelectedVariantsText } from '../lib/variants';
import { recordLocalOrder } from '../lib/customerActivity';
import { X, Plus, Minus, Trash2, MessageCircle, ShoppingCart, Loader2, User, CheckCircle2, ChevronDown, ChevronUp, Tag, Package, UtensilsCrossed, Truck, MessageSquare, Check } from 'lucide-react';

const formatRupiah = (number: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

export default function CartDrawer({
  storeSlug,
  initialStore = null,
}: {
  storeSlug: string;
  initialStore?: PublicStoreSummary | null;
}) {
  const [mounted, setMounted] = useState(false);
  const {
    isDrawerOpen,
    toggleDrawer,
    items,
    updateQuantity,
    updateItemNote,
    removeFromCart,
    clearCart,
    getTotalPrice,
    getTotalWeight,
    setActiveStore,
    tableNumberByStore,
    orderModeByStore,
    setStoreTableNumber,
    setStoreOrderMode,
  } = useCartStore();
  const { settings, incrementCheckoutClick } = useSettingsStore();
  const { showToast, askConfirm } = useFeedbackStore();
  const [dynamicWhatsApp, setDynamicWhatsApp] = useState(initialStore?.whatsapp_number || "");
  const [dynamicTemplate, setDynamicTemplate] = useState(initialStore?.message_template || "");
  const [isStoreActive, setIsStoreActive] = useState(initialStore ? initialStore.is_active !== false : true);
  const [tableOrderingEnabled, setTableOrderingEnabled] = useState(
    Boolean(initialStore?.table_ordering_enabled)
  );
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [isCheckingStock, setIsCheckingStock] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [dineInPayment, setDineInPayment] = useState<'kasir' | 'qris'>('kasir');
  const [showBuyerInfo, setShowBuyerInfo] = useState(false);

  // Promo State
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [promoError, setPromoError] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);

  // Load persistence
  useEffect(() => {
    const savedName = localStorage.getItem('tokowa-buyer-name');
    const savedAddress = localStorage.getItem('tokowa-buyer-address');
    if (savedName) setBuyerName(savedName);
    if (savedAddress) setBuyerAddress(savedAddress);
  }, []);

  // Save persistence
  useEffect(() => {
    localStorage.setItem('tokowa-buyer-name', buyerName);
    localStorage.setItem('tokowa-buyer-address', buyerAddress);
  }, [buyerName, buyerAddress]);
  const [storeId, setStoreId] = useState<string | null>(initialStore?.id || null);
  
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
    setActiveStore(storeSlug);
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError('');

    if (initialStore) {
      setStoreId(initialStore.id);
      setDynamicWhatsApp(initialStore.whatsapp_number);
      setDynamicTemplate(initialStore.message_template || '');
      setIsStoreActive(initialStore.is_active !== false);
      setTableOrderingEnabled(Boolean(initialStore.table_ordering_enabled));
      if (initialStore.table_ordering_enabled && typeof window !== 'undefined') {
        const tableParam = new URLSearchParams(window.location.search).get('meja');
        if (tableParam && tableParam.trim()) {
          setStoreTableNumber(storeSlug, tableParam.trim().slice(0, 24));
          setStoreOrderMode(storeSlug, 'dine-in');
        }
      }
      return;
    }

    if (isMockMode()) return;

    const fetchStoreWA = async () => {
      const { data, error } = await supabase
        .from('stores')
        .select('id, whatsapp_number, message_template, is_active, table_ordering_enabled')
        .eq('slug', storeSlug)
        .maybeSingle();
      
      if (data && !error) {
        setStoreId(data.id);
        setDynamicWhatsApp(data.whatsapp_number);
        setDynamicTemplate(data.message_template);
        setIsStoreActive(data.is_active !== false);
        const canOrderByTable = Boolean(data.table_ordering_enabled);
        setTableOrderingEnabled(canOrderByTable);
        if (canOrderByTable && typeof window !== 'undefined') {
          const tableParam = new URLSearchParams(window.location.search).get('meja');
          if (tableParam && tableParam.trim()) {
            setStoreTableNumber(storeSlug, tableParam.trim().slice(0, 24));
            setStoreOrderMode(storeSlug, 'dine-in');
          }
        }
      }
    };
 
    fetchStoreWA();
  }, [storeSlug, supabase, setActiveStore, initialStore, setStoreTableNumber, setStoreOrderMode]);

  const handleApplyPromo = async () => {
    if (!promoCode || !storeId) return;
    setPromoLoading(true);
    setPromoError('');
    
    try {
      const { data, error } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('store_id', storeId)
        .eq('code', promoCode.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();
        
      if (error || !data) {
        setPromoError('Kode promo tidak valid atau kadaluarsa.');
        setAppliedPromo(null);
        return;
      }
      
      const subtotal = getTotalPrice();
      if (subtotal < data.min_order_amount) {
        setPromoError(`Minimal belanja: ${formatRupiah(data.min_order_amount)}`);
        setAppliedPromo(null);
        return;
      }
      
      setAppliedPromo(data);
      setPromoError('');
    } catch (err) {
      setPromoError('Gagal memverifikasi promo.');
    } finally {
      setPromoLoading(false);
    }
  };

  const removePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError('');
  };

  // Calculate Discount (re-validate min_order_amount dynamically as cart quantity changes)
  const subtotalAmount = getTotalPrice();
  const isPromoBelowMinimum =
    appliedPromo && subtotalAmount < (appliedPromo.min_order_amount || 0);

  let discountAmount = 0;
  if (appliedPromo && !isPromoBelowMinimum) {
    if (appliedPromo.discount_type === 'percentage') {
      discountAmount = (subtotalAmount * appliedPromo.discount_value) / 100;
    } else {
      discountAmount = appliedPromo.discount_value;
    }
    if (discountAmount > subtotalAmount) discountAmount = subtotalAmount;
  }

  const finalCartTotal = subtotalAmount - discountAmount;
  const isStoreReady = isMockMode() || Boolean(storeId && dynamicWhatsApp);
  const currentTableNumber = tableNumberByStore[storeSlug] || '';
  const currentOrderMode =
    tableOrderingEnabled && (orderModeByStore[storeSlug] === 'dine-in' || Boolean(currentTableNumber))
      ? 'dine-in'
      : 'delivery';
  const isDineIn = tableOrderingEnabled && currentOrderMode === 'dine-in';

  if (!mounted) return null;

  const handleWhatsAppCheckout = async () => {
    if (items.length === 0) return;
    if (!isStoreActive) {
      showToast('Maaf, toko sedang libur dan sementara tidak menerima pesanan.', 'warning');
      return;
    }
    if (isDineIn && !currentTableNumber.trim()) {
      showToast('Silakan masukkan nomor meja Anda terlebih dahulu.', 'warning');
      return;
    }

    setIsCheckingStock(true);

    try {
      if (!isMockMode() && storeId) {
        // 1. Utamakan Atomic Checkout RPC (aman dari RLS & race condition)
        const rpcItems = items.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
          selected_variants: item.selectedVariants || [],
          note: item.note || '',
        }));

        const { error: rpcError } = await supabase.rpc('process_whatsapp_checkout', {
          p_store_id: storeId,
          p_items: rpcItems,
          p_promo_code: !isPromoBelowMinimum ? appliedPromo?.code || null : null,
        });

        if (rpcError) {
          // Fallback bila fungsi RPC belum dijalankan di SQL Editor Supabase
          const isRpcMissing =
            rpcError.code === 'PGRST202' ||
            rpcError.code === '42883' ||
            rpcError.message?.includes('process_whatsapp_checkout');

          if (!isRpcMissing) {
            throw new Error(rpcError.message);
          }

          // Agregasi jumlah per product_id karena 1 produk bisa punya beberapa varian di keranjang
          const qtyByProduct = items.reduce<Record<string, { name: string; qty: number }>>((acc, item) => {
            const pid = String(item.id);
            if (!acc[pid]) {
              acc[pid] = { name: item.name, qty: 0 };
            }
            acc[pid].qty += item.quantity;
            return acc;
          }, {});
          const uniqueProductIds = Object.keys(qtyByProduct);

          // Fallback: validasi stok & catat log checkout
          const { data: latestProducts, error: fetchError } = await supabase
            .from('products')
            .select('id, name, stock')
            .in('id', uniqueProductIds);

          if (fetchError) throw new Error('Gagal memverifikasi stok.');

          const outOfStockNames = uniqueProductIds
            .filter((pid) => {
              const dbProduct = latestProducts?.find((p) => String(p.id) === pid);
              return !dbProduct || dbProduct.stock < qtyByProduct[pid].qty;
            })
            .map((pid) => qtyByProduct[pid].name);

          if (outOfStockNames.length > 0) {
            const itemNames = outOfStockNames.join(', ');
            showToast(
              `Stok produk berikut tidak mencukupi atau habis: ${itemNames}. Silakan sesuaikan jumlah pesanan.`,
              'error',
              'Stok Tidak Cukup'
            );
            setIsCheckingStock(false);
            return;
          }

          // Upaya pengurangan stok (mungkin ditolak RLS jika RPC belum dipasang)
          await Promise.all(
            uniqueProductIds.map(async (pid) => {
              const dbProduct = latestProducts?.find((p) => String(p.id) === pid);
              if (dbProduct) {
                const { error: updateError } = await supabase
                  .from('products')
                  .update({ stock: dbProduct.stock - qtyByProduct[pid].qty })
                  .eq('id', pid);
                if (updateError) {
                  console.warn('Stock update skipped due to RLS (jalankan supabase_fixes_migration.sql):', updateError.message);
                }
              }
            })
          );

          const { data: logData, error: logError } = await supabase
            .from('checkout_logs')
            .insert([
              {
                store_id: storeId,
                total_price: finalCartTotal,
                items_count: items.reduce((acc, item) => acc + item.quantity, 0),
              },
            ])
            .select('id')
            .maybeSingle();

          if (logData && !logError) {
            const itemLogs = items.map((item) => ({
              log_id: logData.id,
              product_id: item.id,
              quantity: item.quantity,
              price_at_checkout: item.price,
              selected_variants: item.selectedVariants || [],
              item_note: item.note || '',
            }));
            await supabase.from('order_items').insert(itemLogs);
          }
        }
      }

      // 2. Analytics & WA Redirect
      incrementCheckoutClick(); // Logging analytics (Local fallback)

      const rawPhone = dynamicWhatsApp || (isMockMode() ? settings.whatsappNumber : '') || '6281234567890';
      const phoneNumber = normalizeWhatsAppNumber(rawPhone);

      // Build items string list dynamically
      let itemsList = '';
      items.forEach((item, index) => {
        const variantSummary = formatSelectedVariantsText(item.selectedVariants);
        const variantPart = variantSummary ? ` (${variantSummary})` : '';
        itemsList += `${index + 1}. ${item.name}${variantPart} (x${item.quantity}) - ${formatRupiah(item.price * item.quantity)}\n`;
        if (item.note && item.note.trim()) {
          itemsList += `   _Catatan: ${item.note.trim()}_\n`;
        }
      });

      // Replace the exact tag locations defined by the User in settings
      let text = dynamicTemplate || settings.messageTemplate;

      text = text.replaceAll('[ITEMS_LIST]', () => itemsList.trim());

      let totalDetails = formatRupiah(finalCartTotal);
      if (discountAmount > 0 && appliedPromo && !isPromoBelowMinimum) {
        totalDetails += `\n_(Diskon Promo (${appliedPromo.code}): -${formatRupiah(discountAmount)})_`;
      }

      text = text.replaceAll('[TOTAL]', () => totalDetails);

      const totalWeight = getTotalWeight();
      if (!isDineIn && totalWeight > 0) {
        const weightText =
          totalWeight >= 1000
            ? `${(totalWeight / 1000).toFixed(2)} kg`
            : `${totalWeight} gram`;
        text += `\n*Total Berat: ${weightText}*`;
      }

      if (isDineIn) {
        const tableLabel = currentTableNumber.trim();
        const paymentLabel = dineInPayment === 'qris' ? 'QRIS di Meja' : 'Bayar di Kasir';
        const headerBanner = `🍽️ *PESANAN MEJA: ${tableLabel}*\n`;
        const notesLine = orderNotes.trim() ? `\nCatatan: ${orderNotes.trim()}` : '';
        text = `${headerBanner}\n${text}\n\n*Detail Makan di Tempat:*\nNo. Meja: *${tableLabel}*\nPemesan: ${buyerName || '-'}\nPembayaran: ${paymentLabel}${notesLine}`;
      } else if (buyerName || buyerAddress) {
        text += `\n\n*Data Pengiriman:*\nNama: ${buyerName || '-'}\nAlamat: ${buyerAddress || '-'}`;
      }

      recordLocalOrder({
        storeSlug,
        storeName: initialStore?.store_name || settings.storeName || storeSlug,
        totalPrice: finalCartTotal,
        itemsCount: items.reduce((acc, item) => acc + item.quantity, 0),
        orderMode: isDineIn ? 'dine-in' : 'delivery',
        tableNumber: isDineIn ? currentTableNumber.trim() : undefined,
        items: items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          variantText: formatSelectedVariantsText(item.selectedVariants) || undefined,
          note: item.note?.trim() || undefined,
        })),
      });

      const encodedText = encodeURIComponent(text);
      window.open(`https://wa.me/${phoneNumber}?text=${encodedText}`, '_blank');
      showToast('Rincian pesanan diteruskan ke WhatsApp.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Terjadi kesalahan saat memproses pesanan.', 'error', 'Gagal Checkout');
    } finally {
      setIsCheckingStock(false);
    }
  };

  const handleClearCart = async () => {
    const confirmed = await askConfirm({
      title: 'Kosongkan Keranjang?',
      message: 'Semua produk di keranjang belanja toko ini akan dihapus.',
      confirmText: 'Kosongkan',
      variant: 'danger',
    });
    if (confirmed) {
      clearCart();
      setAppliedPromo(null);
      setPromoCode('');
      setPromoError('');
      showToast('Keranjang belanja telah dikosongkan.', 'info');
    }
  };

  return (
    <>
      {/* Overlay Backdrop */}
      {isDrawerOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-[70] transition-opacity backdrop-blur-sm"
          onClick={toggleDrawer}
        />
      )}

      {/* Drawer Panel */}
      <div className={`fixed inset-y-0 right-0 z-[80] w-full max-w-sm bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 truncate">
              <ShoppingCart className="w-5 h-5 text-primary-500 shrink-0" />
              Keranjang
            </h2>
            {isDineIn && currentTableNumber && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-primary-50 text-primary-700 border border-primary-200 shrink-0">
                Meja {currentTableNumber}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleClearCart}
                className="px-2.5 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                Kosongkan
              </button>
            )}
            <button onClick={toggleDrawer} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 hide-scrollbar">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 animate-in fade-in zoom-in duration-500">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-primary-100 rounded-full blur-2xl opacity-50 animate-pulse" />
                <div className="relative w-28 h-28 bg-white border border-primary-50 rounded-full flex items-center justify-center shadow-xl">
                  <ShoppingCart className="w-12 h-12 text-primary-200" />
                </div>
                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-secondary-500 rounded-full flex items-center justify-center text-white border-4 border-white shadow-lg">
                   <Plus size={20} />
                </div>
              </div>
              
              <h3 className="text-xl font-extrabold text-gray-900 mb-2">Keranjangmu Kosong</h3>
              <p className="text-sm text-gray-500 mb-8 max-w-[200px] leading-relaxed font-medium">
                Sepertinya Anda belum memilih produk premium kami hari ini.
              </p>
              
              <button 
                onClick={toggleDrawer}
                className="bg-primary-600 text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-primary-600/20 hover:bg-primary-700 active:scale-95 transition-all flex items-center gap-2 group"
              >
                Mulai Belanja
                <Plus size={18} className="group-hover:rotate-90 transition-transform" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const itemKey = getCartItemKey(item);
                const isEditingThisNote = editingNoteKey === itemKey;
                return (
                <div key={itemKey} className="flex gap-4 p-3 bg-white border border-gray-100 hover:border-primary-100 rounded-2xl shadow-sm transition-all duration-300 group">
                  <div className="w-20 h-20 shrink-0 rounded-xl bg-gray-50 overflow-hidden border border-gray-50 group-hover:shadow-md transition-shadow flex items-center justify-center">
                     {item.image ? (
                       <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                     ) : (
                       <Package className="w-7 h-7 text-gray-300" />
                     )}
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="text-sm font-bold text-gray-900 truncate pr-2 group-hover:text-primary-700 transition-colors">{item.name}</h3>
                      <button onClick={() => removeFromCart(itemKey)} className="text-gray-300 hover:text-red-500 p-1 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.selectedVariants && item.selectedVariants.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        {item.selectedVariants.map((v, vIdx) => (
                          <span
                            key={`${v.group}-${vIdx}`}
                            className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold"
                          >
                            {v.group}: {v.option}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2 mb-1">
                       <p className="text-primary-600 font-black text-sm">{formatRupiah(item.price)}</p>
                       {item.weight > 0 && (
                         <span className="text-[9px] bg-gray-50 text-gray-400 px-2 py-0.5 rounded-lg font-black border border-gray-100 uppercase tracking-tighter">
                           {item.weight >= 1000 ? `${(item.weight / 1000).toFixed(1)}kg` : `${item.weight}g`}
                         </span>
                       )}
                    </div>

                    {/* Per-item note display or inline editor */}
                    {isEditingThisNote ? (
                      <div className="flex items-center gap-1.5 my-1">
                        <input
                          type="text"
                          value={noteDraft}
                          maxLength={200}
                          autoFocus
                          onChange={(e) => setNoteDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              updateItemNote(itemKey, noteDraft);
                              setEditingNoteKey(null);
                            } else if (e.key === 'Escape') {
                              setEditingNoteKey(null);
                            }
                          }}
                          placeholder="Cth: Less sugar, tanpa biji..."
                          className="flex-1 min-w-0 px-2 py-1 text-[11px] bg-gray-50 border border-primary-300 rounded-lg outline-none text-gray-800"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateItemNote(itemKey, noteDraft);
                            setEditingNoteKey(null);
                          }}
                          className="p-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                          title="Simpan catatan"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteKey(itemKey);
                          setNoteDraft(item.note || '');
                        }}
                        className={`text-left inline-flex items-center gap-1 text-[11px] my-1 transition-colors w-fit max-w-full ${
                          item.note
                            ? 'text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-lg font-medium'
                            : 'text-gray-400 hover:text-primary-600 font-semibold'
                        }`}
                      >
                        <MessageSquare className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {item.note ? `Catatan: ${item.note}` : '+ Tambah catatan menu'}
                        </span>
                      </button>
                    )}
                    
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center bg-gray-100 rounded-xl p-0.5 border border-gray-100">
                        <button onClick={() => updateQuantity(itemKey, item.quantity - 1)} className="w-7 h-7 flex items-center justify-center text-gray-500 hover:bg-white hover:text-primary-600 rounded-lg transition-all shadow-sm">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-black text-gray-900">{item.quantity}</span>
                        <button onClick={() => updateQuantity(itemKey, item.quantity + 1)} className="w-7 h-7 flex items-center justify-center text-gray-500 hover:bg-white hover:text-primary-600 rounded-lg transition-all shadow-sm">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-black text-gray-900">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer & Checkout Action */}
        {items.length > 0 && (
          <div className="border-t border-gray-200 px-5 py-5 bg-gray-50 shadow-inner mt-auto overflow-y-auto max-h-[70vh]">
            
            {/* Dine-In vs Delivery Switcher (when Table Ordering is enabled for store) */}
            {tableOrderingEnabled && (
              <div className="mb-3 grid grid-cols-2 bg-gray-200/70 rounded-xl p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setStoreOrderMode(storeSlug, 'dine-in')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-extrabold transition-all ${
                    isDineIn
                      ? 'bg-white text-primary-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  Makan di Tempat
                </button>
                <button
                  type="button"
                  onClick={() => setStoreOrderMode(storeSlug, 'delivery')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-extrabold transition-all ${
                    !isDineIn
                      ? 'bg-white text-primary-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  Pesan Antar
                </button>
              </div>
            )}

            {/* Table Self-Order Form vs Standard Buyer Address Form */}
            {isDineIn ? (
              <div className="mb-4 bg-white rounded-2xl border border-primary-100 shadow-sm p-3.5 space-y-2.5">
                <div className="grid grid-cols-5 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[10px] font-black uppercase text-gray-500 tracking-wider mb-1">
                      No. Meja *
                    </label>
                    <input
                      type="text"
                      value={currentTableNumber}
                      onChange={(e) => setStoreTableNumber(storeSlug, e.target.value.slice(0, 24))}
                      placeholder="Cth: 05"
                      className="w-full text-xs font-extrabold p-2.5 bg-primary-50/50 border border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-primary-800"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[10px] font-black uppercase text-gray-500 tracking-wider mb-1">
                      Nama (Opsional)
                    </label>
                    <input
                      type="text"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Nama pemesan..."
                      className="w-full text-xs font-bold p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Catatan menu (misal: pedas sedang, es sedikit)..."
                    className="w-full text-xs font-medium p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Pembayaran:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'kasir', label: 'Kasir' },
                        { id: 'qris', label: 'QRIS' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDineInPayment(opt.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border transition-colors ${
                          dineInPayment === opt.id
                            ? 'bg-primary-50 border-primary-300 text-primary-700'
                            : 'bg-gray-50 border-gray-200 text-gray-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Buyer Info Form */
              <div className="mb-4 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all">
                <button 
                  onClick={() => setShowBuyerInfo(!showBuyerInfo)}
                  className="w-full p-3 flex items-center justify-between bg-gray-50/50 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-[10px] font-black uppercase text-gray-500 tracking-widest flex items-center gap-1.5">
                      <User size={12} className="text-primary-500" />
                      Data Penerima (Opsional)
                    </p>
                    {!showBuyerInfo && (buyerName || buyerAddress) && (
                      <p className="text-[11px] font-semibold text-gray-700 truncate mt-0.5">
                        {[buyerName, buyerAddress].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                  {showBuyerInfo ? <ChevronUp size={14} className="text-gray-400 shrink-0" /> : <ChevronDown size={14} className="text-gray-400 shrink-0" />}
                </button>
                
                {showBuyerInfo && (
                  <div className="p-3 pt-0 space-y-2 border-t border-gray-100 mt-2">
                    <input 
                      type="text" 
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Nama Lengkap..." 
                      className="w-full text-xs font-bold p-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                    />
                    <textarea 
                      value={buyerAddress}
                      onChange={(e) => setBuyerAddress(e.target.value)}
                      placeholder="Alamat Lengkap (Jl, No Rumah, dll)..." 
                      rows={2}
                      className="w-full text-xs font-medium p-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all resize-none"
                    />
                    <p className="text-[9px] text-gray-400 font-medium italic">* Tersimpan otomatis untuk pesanan berikutnya.</p>
                  </div>
                )}
              </div>
            )}

            {/* Promo Code Form */}
            <div className="mb-4 bg-white p-2 rounded-xl border border-gray-100 shadow-sm flex flex-col">
              {!appliedPromo ? (
                <div className="flex items-center gap-2">
                  <Tag size={14} className="text-gray-400 ml-1" />
                  <input 
                    type="text" 
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="Punya Kode Promo?" 
                    className="flex-1 text-xs font-bold p-1.5 bg-transparent outline-none uppercase placeholder-gray-400"
                  />
                  <button 
                    onClick={handleApplyPromo}
                    disabled={promoLoading || !promoCode}
                    className="bg-gray-900 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold hover:bg-black disabled:opacity-50 transition-colors shrink-0"
                  >
                    {promoLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Terapkan'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 p-2 rounded-lg">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <div>
                      <p className="text-[10px] font-bold text-green-700">Kode: {appliedPromo.code}</p>
                      <p className="text-[9px] text-green-600 font-medium">
                        {isPromoBelowMinimum
                          ? `Min. belanja ${formatRupiah(appliedPromo.min_order_amount)} belum terpenuhi`
                          : `Diskon ${appliedPromo.discount_type === 'percentage' ? `${appliedPromo.discount_value}%` : formatRupiah(appliedPromo.discount_value)}`}
                      </p>
                    </div>
                  </div>
                  <button onClick={removePromo} className="text-red-500 hover:bg-red-50 p-1.5 rounded-md text-[10px] font-bold transition-colors">
                    Hapus
                  </button>
                </div>
              )}
              {promoError && <p className="text-[9px] text-red-500 font-bold px-2 mt-1">{promoError}</p>}
            </div>

            {/* Total Ringkasan */}
            <div className="space-y-1.5 mb-4 px-1">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-semibold text-xs">Total Belanja (Subtotal):</span>
                <span className="font-bold text-sm text-gray-700">{formatRupiah(getTotalPrice())}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between items-center animate-in fade-in duration-300">
                  <span className="text-green-600 font-bold text-xs flex items-center gap-1">
                    Diskon Promo ({appliedPromo?.code}):
                  </span>
                  <span className="font-bold text-sm text-green-600">-{formatRupiah(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-3 border-t border-gray-200 mt-2">
                <span className="text-gray-900 font-extrabold text-sm">TOTAL TAGIHAN:</span>
                <span className="text-xl font-extrabold text-primary-600 tracking-tight">{formatRupiah(finalCartTotal)}</span>
              </div>
            </div>

            <button 
              onClick={handleWhatsAppCheckout}
              disabled={isCheckingStock || !isStoreActive || !isStoreReady}
              className="w-full bg-secondary-500 hover:bg-secondary-600 active:scale-95 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-secondary-500/20 group border border-secondary-600 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isCheckingStock ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <MessageCircle className="w-5 h-5 group-hover:animate-bounce" />
              )}
              {!isStoreActive
                ? 'Toko Sedang Libur'
                : !isStoreReady
                  ? 'Memuat Info Toko...'
                  : isCheckingStock
                    ? 'Memproses Stok...'
                    : `Bayar via WA - ${formatRupiah(finalCartTotal)}`}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
