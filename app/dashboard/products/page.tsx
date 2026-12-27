"use client";

import { useState, useEffect, useMemo } from 'react';
import { Plus, Minus, Download, Edit, Trash2, X, Image as ImageIcon, Box, Tag, Settings2, Loader2, FileUp, AlertCircle, Sparkles, Search, Eye, EyeOff, ArrowUpDown, Copy, Zap, Layers } from 'lucide-react';
import { useProductStore } from '../../../store/useProductStore';
import { createClient } from '../../../lib/supabase/client';
import { useAuthStore } from '../../../store/useAuthStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { isMockMode } from '../../../lib/env';
import { compressImageFile, sanitizeStorageFileName } from '../../../lib/imageCompression';
import VariantGroupsEditor from '../../../components/VariantGroupsEditor';
import { ProductVariantGroup, normalizeVariantGroups } from '../../../lib/variants';
import * as XLSX from 'xlsx';

const toLocalDateTimeInput = (isoString: string) => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Format Rupiah Helper
const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(angka);
};

export default function ProductsPage() {
const {
  products,
  tenantCategories,
  addProduct,
  setProducts,
  updateProduct,
  deleteProduct,
  bulkAddProducts,
  addCategory,
  removeCategory
} = useProductStore();

const { user } = useAuthStore();
const { showToast, askConfirm } = useFeedbackStore();
const supabase = createClient();
const [loading, setLoading] = useState(true);

// Fetch products from Supabase
useEffect(() => {
  const fetchProducts = async () => {
    if (!user?.store_id || isMockMode()) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', user.store_id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching products:', error);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  fetchProducts();
}, [user?.store_id, setProducts, supabase]);

const currentStoreId = user?.store_id || 'mock-store';

// State Lokal untuk UI
const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
const [newCategoryName, setNewCategoryName] = useState('');
const [searchTerm, setSearchTerm] = useState('');
const [categoryFilter, setCategoryFilter] = useState('Semua');
const [statusFilter, setStatusFilter] = useState<'all' | 'in_stock' | 'out_of_stock' | 'promo' | 'hidden'>('all');
const [sortBy, setSortBy] = useState<'newest' | 'stock_asc' | 'price_asc' | 'price_desc' | 'name_asc'>('newest');
const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

// Filter logic -> Produk milik store aktif
const storeProducts = useMemo(
  () => products.filter((p) => p.store_id === currentStoreId),
  [products, currentStoreId]
);
const categories = useMemo(() => {
  const baseCategories = tenantCategories[currentStoreId] || ['Sayuran', 'Buah', 'Daging'];
  return Array.from(new Set([...baseCategories, ...storeProducts.map((p) => p.category).filter(Boolean)]));
}, [tenantCategories, currentStoreId, storeProducts]);

const catalogCounts = useMemo(() => {
  let inStock = 0;
  let outOfStock = 0;
  let onPromo = 0;
  let hidden = 0;
  storeProducts.forEach((p) => {
    const stockNum = Number(p.stock) || 0;
    const priceNum = Number(p.price) || 0;
    const discNum = Number(p.discount_price) || 0;
    if (p.is_active === false) hidden++;
    if (stockNum <= 0) outOfStock++;
    else if (p.is_active !== false) inStock++;
    if (discNum > 0 && discNum < priceNum) onPromo++;
  });
  return { total: storeProducts.length, inStock, outOfStock, onPromo, hidden };
}, [storeProducts]);

const filteredProducts = useMemo(() => {
  const query = searchTerm.toLowerCase().trim();
  const filtered = storeProducts.filter((p) => {
    const matchSearch = !query || (p.name || '').toLowerCase().includes(query);
    const matchCategory = categoryFilter === 'Semua' || p.category === categoryFilter;
    const stockNum = Number(p.stock) || 0;
    const priceNum = Number(p.price) || 0;
    const discNum = Number(p.discount_price) || 0;
    const matchStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'in_stock'
          ? stockNum > 0 && p.is_active !== false
          : statusFilter === 'out_of_stock'
            ? stockNum <= 0
            : statusFilter === 'promo'
              ? discNum > 0 && discNum < priceNum
              : p.is_active === false;

    return matchSearch && matchCategory && matchStatus;
  });

  if (sortBy === 'newest') return filtered;

  return [...filtered].sort((a, b) => {
    if (sortBy === 'stock_asc') return (Number(a.stock) || 0) - (Number(b.stock) || 0);
    if (sortBy === 'price_asc') return (Number(a.price) || 0) - (Number(b.price) || 0);
    if (sortBy === 'price_desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
    return (a.name || '').localeCompare(b.name || '', 'id');
  });
}, [storeProducts, searchTerm, categoryFilter, statusFilter, sortBy]);

// Modal State
const [isAddModalOpen, setIsAddModalOpen] = useState(false);
const [isEditModalOpen, setIsEditModalOpen] = useState(false);
const [editingId, setEditingId] = useState<string | null>(null);
const [isSubmitting, setIsSubmitting] = useState(false);
const [formData, setFormData] = useState({
  name: '', price: '', description: '', image_url: '', category: 'Sayuran', stock: '0', weight: '0',
  discount_price: '', discount_until: '',
  variants: [] as ProductVariantGroup[],
  allow_item_note: true,
});

const [isImportModalOpen, setIsImportModalOpen] = useState(false);
const [importLoading, setImportLoading] = useState(false);
const [importPreview, setImportPreview] = useState<any[]>([]);
const [isUploading, setIsUploading] = useState(false);
const [isGeneratingAI, setIsGeneratingAI] = useState(false);
const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

const createEmptyFormData = () => ({
  name: '',
  price: '',
  description: '',
  image_url: '',
  category: categories[0] || 'Sayuran',
  stock: '0',
  weight: '0',
  discount_price: '',
  discount_until: '',
  variants: [] as ProductVariantGroup[],
  allow_item_note: true,
});

const openAddModal = () => {
  setFormData(createEmptyFormData());
  setIsAddModalOpen(true);
};

const closeProductModals = () => {
  setIsAddModalOpen(false);
  setIsEditModalOpen(false);
  setEditingId(null);
  setFormData(createEmptyFormData());
};

const validateProductForm = () => {
  const priceNum = Number(formData.price);
  if (formData.discount_price.trim() !== '') {
    const discNum = Number(formData.discount_price);
    if (discNum <= 0 || discNum >= priceNum) {
      showToast('Harga diskon Flash Sale harus lebih kecil dari harga normal.', 'warning');
      return false;
    }
  }
  for (const group of formData.variants) {
    if (!group.name.trim()) {
      showToast('Nama grup varian tidak boleh kosong (atau hapus grup tersebut).', 'warning');
      return false;
    }
    if (group.options.length === 0 || group.options.some((opt) => !opt.label.trim())) {
      showToast(`Setiap opsi pada grup varian "${group.name}" wajib diisi labelnya.`, 'warning');
      return false;
    }
  }
  return true;
};

const handleEditClick = (product: any) => {
  setEditingId(product.id);
  setFormData({
    name: product.name,
    price: product.price.toString(),
    description: product.description || '',
    image_url: product.image_url || '',
    category: product.category || categories[0] || 'Sayuran',
    stock: product.stock.toString(),
    weight: (product.weight || 0).toString(),
    discount_price: (product.discount_price || '').toString(),
    discount_until: product.discount_until ? toLocalDateTimeInput(product.discount_until) : '',
    variants: normalizeVariantGroups(product.variants),
    allow_item_note: product.allow_item_note !== false,
  });
  setIsEditModalOpen(true);
};

const handleUpdateProduct = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!editingId || isSubmitting) return;
  if (!validateProductForm()) return;

  setIsSubmitting(true);
  try {
    const normalizedVariants = normalizeVariantGroups(formData.variants);
    const updatedData = {
      name: formData.name,
      price: Number(formData.price),
      stock: Number(formData.stock),
      category: formData.category,
      image_url: formData.image_url,
      description: formData.description,
      weight: Number(formData.weight),
      discount_price: formData.discount_price ? Number(formData.discount_price) : null,
      discount_until: formData.discount_until ? new Date(formData.discount_until).toISOString() : null,
      variants: normalizedVariants,
      allow_item_note: formData.allow_item_note,
    };

    if (!isMockMode()) {
      const { error } = await supabase
        .from('products')
        .update(updatedData)
        .eq('id', editingId);

      if (error) {
        showToast(`Gagal update produk: ${error.message}`, 'error');
        return;
      }
    }

    const existing = storeProducts.find((p) => p.id === editingId);
    updateProduct({
      id: editingId,
      store_id: currentStoreId,
      is_active: existing?.is_active !== false,
      ...updatedData
    });

    closeProductModals();
    showToast('Perubahan produk disimpan.', 'success');
  } finally {
    setIsSubmitting(false);
  }
};

const handleCreateProduct = async (e: React.FormEvent) => {
  e.preventDefault();
  if (isSubmitting) return;
  if (!validateProductForm()) return;

  setIsSubmitting(true);
  try {
    const newProduct = {
      store_id: currentStoreId,
      name: formData.name,
      price: Number(formData.price),
      stock: Number(formData.stock),
      category: formData.category,
      image_url: formData.image_url,
      description: formData.description,
      weight: Number(formData.weight),
      discount_price: formData.discount_price ? Number(formData.discount_price) : null,
      discount_until: formData.discount_until ? new Date(formData.discount_until).toISOString() : null,
      is_active: true,
      variants: normalizeVariantGroups(formData.variants),
      allow_item_note: formData.allow_item_note,
    };

    if (isMockMode()) {
      addProduct({
        id: 'mock-prod-' + Date.now(),
        ...newProduct
      });
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert([newProduct])
        .select()
        .single();

      if (error) {
        showToast(`Gagal menambah produk: ${error.message}`, 'error');
        return;
      }

      addProduct(data);
    }

    closeProductModals();
    showToast('Produk baru berhasil ditambahkan!', 'success');
  } finally {
    setIsSubmitting(false);
  }
};

const handleDuplicateProduct = async (product: any) => {
  if (duplicatingId) return;
  setDuplicatingId(product.id);
  try {
    const clonedPayload = {
      store_id: currentStoreId,
      name: `${product.name} (Salinan)`,
      price: Number(product.price) || 0,
      stock: Number(product.stock) || 0,
      category: product.category || categories[0] || 'Sayuran',
      image_url: product.image_url || '',
      description: product.description || '',
      weight: Number(product.weight) || 0,
      discount_price: product.discount_price || null,
      discount_until: product.discount_until || null,
      is_active: true,
      variants: normalizeVariantGroups(product.variants),
      allow_item_note: product.allow_item_note !== false,
    };

    if (isMockMode()) {
      addProduct({
        id: `mock-copy-${Date.now()}`,
        ...clonedPayload,
      });
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert([clonedPayload])
        .select()
        .single();
      if (error) {
        showToast(`Gagal menduplikasi produk: ${error.message}`, 'error');
        return;
      }
      addProduct(data);
    }
    showToast(`Produk "${product.name}" berhasil diduplikasi.`, 'success');
  } finally {
    setDuplicatingId(null);
  }
};

const handleToggleProductActive = async (product: any) => {
  const nextActive = product.is_active === false;
  if (!isMockMode()) {
    const { error } = await supabase
      .from('products')
      .update({ is_active: nextActive })
      .eq('id', product.id);
    if (error) {
      showToast(`Gagal mengubah status produk: ${error.message}`, 'error');
      return;
    }
  }
  updateProduct({ ...product, is_active: nextActive });
  showToast(nextActive ? 'Produk ditampilkan di etalase.' : 'Produk disembunyikan dari etalase.', 'info');
};

const handleQuickStockChange = async (product: any, delta: number) => {
  const currentStock = Number(product.stock) || 0;
  const nextStock = Math.max(0, currentStock + delta);
  if (nextStock === currentStock || updatingStockId === product.id) return;

  setUpdatingStockId(product.id);
  updateProduct({ ...product, stock: nextStock });

  if (!isMockMode()) {
    const { error } = await supabase
      .from('products')
      .update({ stock: nextStock })
      .eq('id', product.id);
    if (error) {
      updateProduct({ ...product, stock: currentStock });
      setUpdatingStockId(null);
      showToast(`Gagal memperbarui stok: ${error.message}`, 'error');
      return;
    }
  }
  setUpdatingStockId(null);
};

const renderProductPrice = (product: any, compact = false) => {
  const normalPrice = Number(product.price) || 0;
  const discountPrice = Number(product.discount_price) || 0;
  const hasDiscount = discountPrice > 0 && discountPrice < normalPrice;
  const percentOff = hasDiscount ? Math.round(((normalPrice - discountPrice) / normalPrice) * 100) : 0;

  if (!hasDiscount) {
    return (
      <span className={`font-extrabold text-primary-600 tracking-tight ${compact ? 'text-sm' : ''}`}>
        {formatRupiah(normalPrice)}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`font-extrabold text-orange-600 tracking-tight ${compact ? 'text-sm' : ''}`}>
        {formatRupiah(discountPrice)}
      </span>
      <span className="text-[11px] text-gray-400 line-through font-medium">
        {formatRupiah(normalPrice)}
      </span>
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 text-[10px] font-black">
        <Zap className="w-2.5 h-2.5 fill-orange-500 text-orange-500" />-{percentOff}%
      </span>
    </div>
  );
};

const renderStockStepper = (product: any, compact = false) => {
  const stockCount = Number(product.stock) || 0;
  const isUpdating = updatingStockId === product.id;
  const btnSize = compact ? 'w-6 h-6' : 'w-7 h-7';
  const textSize = compact ? 'text-[11px]' : 'text-xs';

  return (
    <div
      className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-50 p-0.5"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => handleQuickStockChange(product, -1)}
        disabled={stockCount <= 0 || isUpdating}
        aria-label={`Kurangi stok ${product.name}`}
        title="Kurangi stok"
        className={`${btnSize} flex items-center justify-center rounded-lg text-gray-600 hover:bg-white hover:text-red-600 active:scale-95 transition-all disabled:opacity-35 disabled:pointer-events-none`}
      >
        <Minus className="w-3 h-3" />
      </button>
      <span
        className={`${textSize} font-extrabold px-2 tabular-nums whitespace-nowrap ${
          stockCount > 0 ? 'text-green-700' : 'text-red-600'
        }`}
      >
        {stockCount} Unit
      </span>
      <button
        type="button"
        onClick={() => handleQuickStockChange(product, 1)}
        disabled={isUpdating}
        aria-label={`Tambah stok ${product.name}`}
        title="Tambah stok"
        className={`${btnSize} flex items-center justify-center rounded-lg text-gray-600 hover:bg-white hover:text-primary-600 active:scale-95 transition-all disabled:opacity-35 disabled:pointer-events-none`}
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
};

const renderProductFormFields = (formId: string, onSubmit: (e: React.FormEvent) => void) => {
  const parsedPrice = Number(formData.price) || 0;
  const parsedDiscountPrice =
    formData.discount_price.trim() !== '' ? Number(formData.discount_price) : null;
  const isDiscountInvalid =
    parsedDiscountPrice !== null && (parsedDiscountPrice <= 0 || parsedDiscountPrice >= parsedPrice);
  const discountPercent =
    parsedDiscountPrice !== null &&
    parsedPrice > 0 &&
    parsedDiscountPrice > 0 &&
    parsedDiscountPrice < parsedPrice
      ? Math.round(((parsedPrice - parsedDiscountPrice) / parsedPrice) * 100)
      : 0;
  const discountSavings =
    discountPercent > 0 && parsedDiscountPrice !== null ? parsedPrice - parsedDiscountPrice : 0;

  return (
    <form id={formId} onSubmit={onSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1.5">Nama Produk</label>
        <input
          type="text"
          required
          value={formData.name}
          onChange={e => setFormData({ ...formData, name: e.target.value })}
          placeholder="Misal: Sayur Bayam Organik"
          className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">Harga (Rp)</label>
          <input
            type="number"
            required
            min="0"
            value={formData.price}
            onChange={e => setFormData({ ...formData, price: e.target.value })}
            placeholder="0"
            className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">Stok Produk</label>
          <input
            type="number"
            required
            min="0"
            value={formData.stock}
            onChange={e => setFormData({ ...formData, stock: e.target.value })}
            placeholder="0"
            className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900"
          />
        </div>
      </div>

      {/* Flash Sale Section */}
      <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 space-y-3">
        <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest flex items-center gap-1.5">
          <Sparkles className="w-3 h-3" />
          Pengaturan Flash Sale (Opsional)
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-orange-700 mb-1">Harga Diskon (Rp)</label>
            <input
              type="number"
              min="0"
              value={formData.discount_price}
              onChange={e => setFormData({ ...formData, discount_price: e.target.value })}
              placeholder="Cth: 45000"
              className="w-full border-orange-200 rounded-lg focus:ring-orange-500 focus:border-orange-500 p-2 bg-white border outline-none font-medium text-gray-900 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-orange-700 mb-1">Berakhir Pada</label>
            <input
              type="datetime-local"
              value={formData.discount_until}
              onChange={e => setFormData({ ...formData, discount_until: e.target.value })}
              className="w-full border-orange-200 rounded-lg focus:ring-orange-500 focus:border-orange-500 p-2 bg-white border outline-none font-medium text-gray-900 text-sm"
            />
          </div>
        </div>
        {parsedDiscountPrice !== null && (
          isDiscountInvalid ? (
            <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              Harga diskon harus lebih kecil dari harga normal ({formatRupiah(parsedPrice)}).
            </p>
          ) : discountPercent > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-orange-200 rounded-xl px-3 py-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black bg-orange-500 text-white">
                Hemat {discountPercent}%
              </span>
              <span className="text-xs font-bold text-orange-800">
                Potongan {formatRupiah(discountSavings)} • Promo {formatRupiah(parsedDiscountPrice)}
              </span>
            </div>
          ) : null
        )}
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1.5">Berat Produk (Gram)</label>
        <input
          type="number"
          required
          min="0"
          value={formData.weight}
          onChange={e => setFormData({ ...formData, weight: e.target.value })}
          placeholder="Contoh: 1000 untuk 1kg"
          className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1.5">Foto Produk</label>
        <div className="flex flex-col gap-4">
          <div className="flex gap-4 items-center">
            <div className="w-16 h-16 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0 overflow-hidden relative group">
              {formData.image_url ? (
                <img src={formData.image_url} alt={formData.name || 'Preview produk'} className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-6 h-6 text-gray-400" />
              )}
              {isUploading && (
                <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  disabled={isUploading}
                />
                <button
                  type="button"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors shadow-sm"
                >
                  <FileUp className="w-4 h-4 text-primary-600" />
                  {isUploading ? 'Mengunggah...' : 'Pilih File (JPG/PNG)'}
                </button>
              </div>
              <p className="text-[10px] text-gray-400 font-medium italic">* Maksimal 2MB. Format: JPG, PNG, WEBP.</p>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <ImageIcon className="h-3.5 w-3.5 text-gray-400" />
            </div>
            <input
              type="url"
              value={formData.image_url}
              onChange={e => setFormData({ ...formData, image_url: e.target.value })}
              placeholder="Atau tempel URL gambar di sini..."
              className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 pl-9 p-2.5 bg-gray-50 border outline-none font-medium text-gray-900 text-xs"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-bold text-gray-700">Deskripsi Produk</label>
          <button
            type="button"
            onClick={handleGenerateAIDescription}
            disabled={isGeneratingAI || !formData.name}
            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-primary-600 bg-primary-50 px-2 py-1 rounded-lg hover:bg-primary-100 transition-colors disabled:opacity-50"
          >
            {isGeneratingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            Bantu Tulis (AI)
          </button>
        </div>
        <textarea
          required
          rows={3}
          value={formData.description}
          onChange={e => setFormData({ ...formData, description: e.target.value })}
          placeholder="Jelaskan detail barang..."
          className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900 resize-y"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1.5">Kategori</label>
        <select
          required
          value={formData.category}
          onChange={e => setFormData({ ...formData, category: e.target.value })}
          className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900"
        >
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <VariantGroupsEditor
        variants={formData.variants}
        allowItemNote={formData.allow_item_note}
        onVariantsChange={(next) => setFormData({ ...formData, variants: next })}
        onAllowItemNoteChange={(next) => setFormData({ ...formData, allow_item_note: next })}
      />
    </form>
  );
};

const handleDelete = async (id: string) => {
  const confirmed = await askConfirm({
    title: 'Hapus Produk?',
    message: 'Produk ini akan dihapus secara permanen dari etalase toko Anda.',
    confirmText: 'Hapus Permanen',
    variant: 'danger',
  });
  if (confirmed) {
    if (!isMockMode()) {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) {
        showToast(`Gagal menghapus produk: ${error.message}`, 'error');
        return;
      }
    }

    deleteProduct(id);
    showToast('Produk berhasil dihapus.', 'info');
  }
};

const handleAddCategory = (e: React.FormEvent) => {
  e.preventDefault();
  if (newCategoryName.trim()) {
    addCategory(currentStoreId, newCategoryName.trim());
    setNewCategoryName('');
  }
};

const downloadTemplate = () => {
  const data = [
    {
      "Nama": "Sayur Bayam Segar",
      "Harga": 5000,
      "Stok": 100,
      "Kategori": "Sayuran",
      "Deskripsi": "Bayam hijau petikan pagi hari",
      "Berat (Gram)": 250,
      "URL Foto": "https://images.unsplash.com/photo-1576045057995-568f588f82fb?q=80&w=200&auto=format&fit=crop"
    }
  ];
  
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Template Produk");
  
  // Set column widths
  const wscols = [
    {wch: 25}, {wch: 10}, {wch: 8}, {wch: 15}, {wch: 40}, {wch: 12}, {wch: 40}
  ];
  worksheet['!cols'] = wscols;
  
  XLSX.writeFile(workbook, "template_produk_tokowa.xlsx");
};

const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    const data = new Uint8Array(event.target?.result as ArrayBuffer);
    const workbook = XLSX.read(data, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    
    let invalidUrlCount = 0;

    // Simple validation & mapping
    const mappedData = jsonData.map((row: any) => {
      let imageUrl = row['URL Foto'] || '';
      if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
        imageUrl = '';
        invalidUrlCount++;
      }
      return {
        name: row['Nama'] || '',
        price: Number(row['Harga']) || 0,
        stock: Number(row['Stok']) || 0,
        category: row['Kategori'] || 'Sayuran',
        description: row['Deskripsi'] || '',
        weight: Number(row['Berat (Gram)']) || 0,
        image_url: imageUrl
      };
    }).filter((p: any) => p.name !== '');

    if (invalidUrlCount > 0) {
      showToast(`Ditemukan ${invalidUrlCount} produk dengan URL Foto tidak valid (harus http:// atau https://). Gambar tersebut diabaikan.`, 'warning');
    }

    setImportPreview(mappedData);
  };
  reader.readAsArrayBuffer(file);
};

const handleConfirmImport = async () => {
  if (importPreview.length === 0) return;
  setImportLoading(true);

  try {
    const productsToInsert = importPreview.map((p, idx) => ({
      ...p,
      store_id: currentStoreId,
      is_active: true,
      ...(isMockMode() ? { id: `mock-import-${Date.now()}-${idx}` } : {})
    }));

    if (isMockMode()) {
      bulkAddProducts(productsToInsert);
      showToast(`Berhasil mengimpor ${productsToInsert.length} produk!`, 'success');
      setIsImportModalOpen(false);
      setImportPreview([]);
      return;
    }

    const { data, error } = await supabase
      .from('products')
      .insert(productsToInsert)
      .select();

    if (error) throw error;

    if (data) {
      bulkAddProducts(data);
      showToast(`Berhasil mengimpor ${data.length} produk!`, 'success');
      setIsImportModalOpen(false);
      setImportPreview([]);
    }
  } catch (err: any) {
    showToast(`Gagal impor: ${err.message}`, 'error');
  } finally {
    setImportLoading(false);
  }
};

const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

  setIsUploading(true);
  try {
    const { blob, extension } = await compressImageFile(file, {
      maxDimension: 1000,
      quality: 0.82,
    });
    const safeName = sanitizeStorageFileName(file.name, extension);
    const fileName = `${currentStoreId}/${safeName}`;

    if (isMockMode()) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setFormData((prev) => ({ ...prev, image_url: reader.result as string }));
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

    setFormData((prev) => ({ ...prev, image_url: publicUrl }));
  } catch (err: any) {
    showToast(`Gagal upload gambar: ${err.message}. Pastikan bucket 'product-images' sudah dibuat di Supabase.`, 'error');
  } finally {
    setIsUploading(false);
  }
};

const handleGenerateAIDescription = async () => {
  if (!formData.name) {
    showToast("Ketik nama produk terlebih dahulu agar AI bisa membuatkan deskripsi yang pas.", 'warning');
    return;
  }

  setIsGeneratingAI(true);
  try {
    const response = await fetch('/api/ai/description', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.name,
        category: formData.category,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Gagal menghasilkan deskripsi AI.');
    }

    setFormData((prev) => ({ ...prev, description: data.description || '' }));
    showToast('Deskripsi produk berhasil dibuat dengan AI!', 'success');
  } catch (err: any) {
    console.error("AI Error:", err);
    showToast(err?.message || "Gagal menggunakan AI. Pastikan API Key valid atau coba lagi nanti.", 'error');
  } finally {
    setIsGeneratingAI(false);
  }
};

return (
  <>
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Manajemen Produk</h1>
        <p className="text-sm text-gray-500 mt-1 font-medium">Atur stok cepat, harga promo Flash Sale, dan kelola etalase toko Anda.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="flex items-center gap-2 px-3 sm:px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl font-bold text-xs sm:text-sm hover:bg-emerald-100 transition-colors shadow-sm"
        >
          <FileUp className="w-4 h-4" />
          <span className="hidden sm:inline">Impor Excel</span>
          <span className="sm:hidden">Impor</span>
        </button>
        <button
          onClick={() => setIsCategoryModalOpen(true)}
          className="flex items-center gap-2 px-3 sm:px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl font-bold text-xs sm:text-sm hover:bg-gray-50 transition-colors shadow-sm"
        >
          <Settings2 className="w-4 h-4 text-primary-600" />
          <span className="hidden sm:inline">Kelola Kategori</span>
          <span className="sm:hidden">Kategori</span>
        </button>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-3 sm:px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-700 transition-colors shadow-sm shadow-primary-500/30"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Produk Baru</span>
          <span className="sm:hidden">Tambah</span>
        </button>
      </div>
    </div>

    {/* Katalog Ringkasan Strip */}
    {!loading && storeProducts.length > 0 && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { key: 'all' as const, label: 'Total Produk', value: catalogCounts.total, tone: 'text-gray-900', pill: 'bg-gray-100 text-gray-600' },
          { key: 'in_stock' as const, label: 'Siap Dijual', value: catalogCounts.inStock, tone: 'text-primary-600', pill: 'bg-primary-50 text-primary-700' },
          { key: 'out_of_stock' as const, label: 'Stok Habis (0)', value: catalogCounts.outOfStock, tone: catalogCounts.outOfStock > 0 ? 'text-red-600' : 'text-gray-900', pill: 'bg-red-50 text-red-600' },
          { key: 'promo' as const, label: 'Flash Sale Aktif', value: catalogCounts.onPromo, tone: 'text-orange-600', pill: 'bg-orange-50 text-orange-700' },
        ].map((card) => {
          const isSelected = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter(isSelected && card.key !== 'all' ? 'all' : card.key)}
              className={`text-left bg-white rounded-2xl p-3.5 sm:p-4 border transition-all shadow-sm hover:shadow ${
                isSelected ? 'border-primary-500 ring-2 ring-primary-100' : 'border-gray-100 hover:border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-gray-400">{card.label}</span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${card.pill}`}>
                  Filter
                </span>
              </div>
              <p className={`text-xl font-black mt-1 ${card.tone}`}>{card.value}</p>
            </button>
          );
        })}
      </div>
    )}

    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden min-h-[400px] flex flex-col">
      {!loading && storeProducts.length > 0 && (
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama produk..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-primary-500"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="flex-1 sm:flex-none px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-bold text-gray-700 outline-none focus:border-primary-500"
              >
                <option value="Semua">Semua Kategori ({storeProducts.length})</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <div className="relative">
                <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Urutkan produk"
                  className="pl-8 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-bold text-gray-700 outline-none focus:border-primary-500"
                >
                  <option value="newest">Terbaru</option>
                  <option value="stock_asc">Stok Terdikit</option>
                  <option value="price_asc">Harga Termurah</option>
                  <option value="price_desc">Harga Termahal</option>
                  <option value="name_asc">Nama A–Z</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { key: 'all' as const, label: `Semua (${catalogCounts.total})` },
              { key: 'in_stock' as const, label: `Siap Jual (${catalogCounts.inStock})` },
              { key: 'out_of_stock' as const, label: `Stok Habis (${catalogCounts.outOfStock})` },
              { key: 'promo' as const, label: `Promo (${catalogCounts.onPromo})` },
              { key: 'hidden' as const, label: `Disembunyikan (${catalogCounts.hidden})` },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  statusFilter === pill.key
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Memuat katalog produk...</p>
        </div>
      ) : filteredProducts.length > 0 ? (
        <div>
          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y divide-gray-100">
            {filteredProducts.map((product) => (
              <div key={product.id} className={`p-4 flex gap-3 hover:bg-gray-50 transition-colors ${product.is_active === false ? 'opacity-60' : ''}`}>
                <div className="w-14 h-14 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold text-gray-900 text-sm truncate">{product.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                          {product.category}
                          {product.is_active === false && ' • Disembunyikan'}
                          {(Number(product.sold_count) || 0) > 0 && ` • Dipesan ${product.sold_count}x`}
                        </p>
                        {normalizeVariantGroups(product.variants).length > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            <Layers className="w-2.5 h-2.5" />
                            {normalizeVariantGroups(product.variants).length} Varian
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={() => handleToggleProductActive(product)}
                        title={product.is_active === false ? 'Tampilkan Produk' : 'Sembunyikan Produk'}
                        className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                      >
                        {product.is_active === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDuplicateProduct(product)}
                        disabled={duplicatingId === product.id}
                        title="Duplikat Produk"
                        className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-40"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleEditClick(product)}
                        title="Edit Produk"
                        className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        title="Hapus Produk"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 mt-2">
                    {renderProductPrice(product, true)}
                    {renderStockStepper(product, true)}
                    {(product.weight || 0) > 0 && (
                      <span className="text-[10px] text-gray-400 font-bold">{product.weight}g</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 text-sm">
                  <th className="p-5 font-bold w-16">Foto</th>
                  <th className="p-5 font-bold">Produk</th>
                  <th className="p-5 font-bold">Harga</th>
                  <th className="p-5 font-bold">Stok</th>
                  <th className="p-5 font-bold">Berat</th>
                  <th className="p-5 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className={`hover:bg-gray-50 transition-colors group ${product.is_active === false ? 'opacity-60' : ''}`}>
                    <td className="p-4">
                      <div className="w-12 h-12 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td className="p-5">
                      <p className="font-extrabold text-gray-900">{product.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <p className="text-xs text-gray-500 font-medium">
                          {product.category}
                          {product.is_active === false && ' • Disembunyikan'}
                          {(Number(product.sold_count) || 0) > 0 && ` • Dipesan ${product.sold_count}x`}
                        </p>
                        {normalizeVariantGroups(product.variants).length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                            <Layers className="w-3 h-3" />
                            {normalizeVariantGroups(product.variants).length} Varian
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-5">{renderProductPrice(product)}</td>
                    <td className="p-5">
                      {renderStockStepper(product)}
                    </td>
                    <td className="p-5 font-medium text-gray-600">
                      {product.weight || 0}g
                    </td>
                    <td className="p-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleProductActive(product)}
                          title={product.is_active === false ? 'Tampilkan Produk' : 'Sembunyikan Produk'}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors border border-transparent hover:border-amber-100"
                        >
                          {product.is_active === false ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => handleDuplicateProduct(product)}
                          disabled={duplicatingId === product.id}
                          title="Duplikat Produk"
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-emerald-100 disabled:opacity-40"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditClick(product)}
                          title="Edit Produk"
                          className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors border border-transparent hover:border-primary-100"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          title="Hapus Produk"
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : storeProducts.length > 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <Search className="w-10 h-10 text-gray-300 mb-3" />
          <h3 className="text-lg font-extrabold text-gray-900 mb-1">Produk tidak ditemukan</h3>
          <p className="text-sm text-gray-500 mb-5">Coba ubah kata kunci pencarian, kategori, atau filter status stok.</p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setCategoryFilter('Semua');
              setStatusFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-extrabold hover:bg-gray-200 transition-colors"
          >
            Reset Semua Filter
          </button>
        </div>
      ) : (
        // EMPTY STATE (Toko Kosong)
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center h-full">
          <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
            <Box className="w-12 h-12 text-gray-300" />
          </div>
          <h3 className="text-xl font-extrabold text-gray-900 mb-2">Toko Anda masih kosong.</h3>
          <p className="text-gray-500 max-w-sm mb-8 font-medium">Mulai tambahkan produk pertama Anda secara manual atau impor cepat lewat file Excel!</p>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition"
          >
            <Plus className="w-5 h-5" />
            Tambah Produk Pertama
          </button>
        </div>
      )}
    </div>

    {/* Modal Tambah Produk */}
    {isAddModalOpen && (
      <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col h-fit max-h-[90vh]">
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <h3 className="text-xl font-extrabold text-gray-900">Tambah Produk</h3>
            <button
              onClick={closeProductModals}
              className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 md:p-8 overflow-y-auto form-scrollbar text-left">
            {renderProductFormFields('add-product-form', handleCreateProduct)}
          </div>
          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
            <button type="button" onClick={closeProductModals} className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-bold text-gray-600 hover:bg-white transition-colors">Batal</button>
            <button type="submit" form="add-product-form" disabled={isSubmitting} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 transition-all shadow-md active:scale-95 disabled:opacity-50">
              {isSubmitting ? 'Menyimpan...' : 'Simpan Data'}
            </button>
          </div>
        </div>
      </div>
    )}

    {/* Modal Edit Produk */}
    {isEditModalOpen && (
      <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col h-fit max-h-[90vh]">
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <h3 className="text-xl font-extrabold text-gray-900">Edit Produk</h3>
            <button
              onClick={closeProductModals}
              className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 md:p-8 overflow-y-auto form-scrollbar text-left">
            {renderProductFormFields('edit-product-form', handleUpdateProduct)}
          </div>
          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
            <button type="button" onClick={closeProductModals} className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-bold text-gray-600 hover:bg-white transition-colors">Batal</button>
            <button type="submit" form="edit-product-form" disabled={isSubmitting} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 transition-all shadow-md active:scale-95 disabled:opacity-50">
              {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </div>
      </div>
    )}
    {/* Modal Kelola Kategori */}
    {isCategoryModalOpen && (
      <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col h-fit max-h-[90vh]">
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
               <div className="bg-primary-100 p-2 rounded-lg">
                  <Tag className="w-5 h-5 text-primary-600" />
               </div>
               <h3 className="text-xl font-extrabold text-gray-900">Kelola Kategori</h3>
            </div>
            <button onClick={() => setIsCategoryModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-6 space-y-6">
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input 
                type="text" 
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Tambah kategori baru..." 
                className="flex-1 border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-2.5 bg-gray-50 border outline-none font-medium text-sm"
              />
              <button type="submit" className="px-4 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors">Tambah</button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Daftar Kategori</p>
              {categories.map((cat) => (
                <div key={cat} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 group">
                  <span className="text-sm font-bold text-gray-700">{cat}</span>
                  <button 
                    onClick={() => removeCategory(currentStoreId, cat)}
                    aria-label={`Hapus kategori ${cat}`}
                    title="Hapus Kategori"
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end">
            <button onClick={() => setIsCategoryModalOpen(false)} className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-black transition-colors">Selesai</button>
          </div>
        </div>
      </div>
    )}
    {/* Modal Impor Excel */}
    {isImportModalOpen && (
      <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col h-fit max-h-[90vh]">
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
               <div className="bg-emerald-100 p-2 rounded-lg">
                  <FileUp className="w-5 h-5 text-emerald-600" />
               </div>
               <h3 className="text-xl font-extrabold text-gray-900">Impor Produk via Excel</h3>
            </div>
            <button onClick={() => { setIsImportModalOpen(false); setImportPreview([]); }} className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-6 md:p-8 overflow-y-auto form-scrollbar">
            {importPreview.length === 0 ? (
              <div className="space-y-6">
                <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-5 flex gap-4">
                  <AlertCircle className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div className="text-sm">
                    <p className="font-bold text-emerald-950 mb-1">Panduan Impor Excel</p>
                    <p className="text-emerald-800 leading-relaxed mb-3">Gunakan template resmi kami untuk menghindari kesalahan data. Pastikan kolom Nama dan Harga terisi dengan benar.</p>
                    <button onClick={downloadTemplate} className="text-primary-600 font-bold hover:underline flex items-center gap-1.5">
                      <Download className="w-4 h-4" /> Unduh Template Excel
                    </button>
                  </div>
                </div>

                <div className="border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center hover:border-primary-400 transition-colors bg-gray-50/50 group relative">
                  <input 
                    type="file" 
                    accept=".xlsx, .xls" 
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <FileUp className="w-8 h-8 text-primary-500" />
                    </div>
                    <p className="font-extrabold text-gray-900 block">Pilih file Excel Anda</p>
                    <p className="text-sm text-gray-500 mt-1">atau seret file ke sini (.xlsx, .xls)</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-gray-700">Preview Data ({importPreview.length} Produk Terdeteksi)</p>
                  <button onClick={() => setImportPreview([])} className="text-xs font-bold text-red-500 hover:underline">Hapus & Pilih File Lain</button>
                </div>
                
                <div className="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-gray-50 font-bold text-gray-500 border-b border-gray-100">
                      <tr>
                        <th className="p-3">Nama</th>
                        <th className="p-3">Harga</th>
                        <th className="p-3">Stok</th>
                        <th className="p-3">Kategori</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 bg-white italic">
                      {importPreview.slice(0, 10).map((p, idx) => (
                        <tr key={idx}>
                          <td className="p-3 font-medium text-gray-900">{p.name}</td>
                          <td className="p-3 text-primary-600">{formatRupiah(p.price)}</td>
                          <td className="p-3">{p.stock}</td>
                          <td className="p-3 text-gray-500">{p.category}</td>
                        </tr>
                      ))}
                      {importPreview.length > 10 && (
                        <tr>
                          <td colSpan={4} className="p-3 text-center bg-gray-50 text-gray-400 font-medium">... dan {importPreview.length - 10} produk lainnya</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
            <button 
              onClick={() => { setIsImportModalOpen(false); setImportPreview([]); }} 
              className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-bold text-gray-600 hover:bg-white transition-colors"
            >
              Batal
            </button>
            <button 
              disabled={importPreview.length === 0 || importLoading}
              onClick={handleConfirmImport}
              className="flex items-center gap-2 px-8 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50 active:scale-95"
            >
              {importLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
              {importLoading ? 'Memproses...' : `Konfirmasi Impor ${importPreview.length} Produk`}
            </button>
          </div>
        </div>
      </div>
    )}
  </>
);
}
