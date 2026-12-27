"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  Trash2,
  X,
  MessageSquareQuote,
  Loader2,
  Star,
  CheckCheck,
  Edit,
  Eye,
  EyeOff,
  Search,
  ExternalLink,
} from 'lucide-react';
import { createClient } from '../../../lib/supabase/client';
import { useAuthStore } from '../../../store/useAuthStore';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { isMockMode } from '../../../lib/env';

interface TestimonialItem {
  id: string;
  store_id: string;
  customer_name: string;
  content: string;
  rating: number;
  is_active?: boolean;
  created_at: string;
}

const TESTIMONIAL_STARTER_SNIPPETS = [
  {
    label: 'Pengiriman Cepat',
    customer_name: 'Kak Rina',
    content: 'Pesanan cepat banget diprosesnya, packing rapi dan rasa sesuai deskripsi. Bakal repeat order lagi.',
    rating: 5,
  },
  {
    label: 'Minuman / Kuliner Enak',
    customer_name: 'Mas Dimas',
    content: 'Porsinya pas, kurang manisnya juga sesuai catatan. Praktis banget tinggal pesan lewat link WA.',
    rating: 5,
  },
  {
    label: 'Pelayanan Ramah',
    customer_name: 'Ibu Sari',
    content: 'Adminnya responsif di WhatsApp, pilihan menunya jelas dan gampang pilih varian.',
    rating: 5,
  },
];

export default function TestimonialsPage() {
  const { user } = useAuthStore();
  const { settings } = useSettingsStore();
  const { showToast, askConfirm } = useFeedbackStore();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | '4' | 'low'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    customer_name: '',
    content: '',
    rating: 5,
    is_active: true,
  });

  useEffect(() => {
    const fetchTestimonials = async () => {
      if (!user?.store_id || isMockMode()) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .eq('store_id', user.store_id)
        .order('created_at', { ascending: false });

      if (error) {
        showToast(`Gagal memuat testimoni: ${error.message}`, 'error');
      } else if (data) {
        setTestimonials(data as TestimonialItem[]);
      }
      setLoading(false);
    };
    fetchTestimonials();
  }, [user?.store_id, supabase, showToast]);

  const stats = useMemo(() => {
    const total = testimonials.length;
    const active = testimonials.filter((t) => t.is_active !== false).length;
    const avg =
      total > 0
        ? (
            testimonials.reduce(
              (sum, t) => sum + Math.min(5, Math.max(1, Number(t.rating) || 5)),
              0
            ) / total
          ).toFixed(1)
        : '0.0';
    return { total, active, avg };
  }, [testimonials]);

  const filteredTestimonials = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return testimonials.filter((t) => {
      const ratingVal = Math.min(5, Math.max(1, Number(t.rating) || 5));
      const isActive = t.is_active !== false;

      if (ratingFilter === '5' && ratingVal !== 5) return false;
      if (ratingFilter === '4' && ratingVal !== 4) return false;
      if (ratingFilter === 'low' && ratingVal >= 4) return false;

      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'hidden' && isActive) return false;

      if (!q) return true;
      return (
        (t.customer_name || '').toLowerCase().includes(q) ||
        (t.content || '').toLowerCase().includes(q)
      );
    });
  }, [testimonials, searchTerm, ratingFilter, statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      customer_name: '',
      content: '',
      rating: 5,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: TestimonialItem) => {
    setEditingId(item.id);
    setFormData({
      customer_name: item.customer_name || '',
      content: item.content || '',
      rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
      is_active: item.is_active !== false,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.store_id && !isMockMode()) return;
    if (saving) return;

    const cleanName = formData.customer_name.trim();
    const cleanContent = formData.content.trim();
    const safeRating = Math.min(5, Math.max(1, Number(formData.rating) || 5));

    if (!cleanName || !cleanContent) {
      showToast('Nama pelanggan dan isi testimoni wajib diisi.', 'warning');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        if (!isMockMode()) {
          const { data, error } = await supabase
            .from('testimonials')
            .update({
              customer_name: cleanName,
              content: cleanContent,
              rating: safeRating,
              is_active: formData.is_active,
            })
            .eq('id', editingId)
            .select()
            .single();

          if (error) {
            showToast(`Gagal memperbarui testimoni: ${error.message}`, 'error');
            return;
          }

          setTestimonials((prev) =>
            prev.map((item) => (item.id === editingId ? (data as TestimonialItem) : item))
          );
        } else {
          setTestimonials((prev) =>
            prev.map((item) =>
              item.id === editingId
                ? {
                    ...item,
                    customer_name: cleanName,
                    content: cleanContent,
                    rating: safeRating,
                    is_active: formData.is_active,
                  }
                : item
            )
          );
        }
        closeModal();
        showToast('Perubahan testimoni disimpan.', 'success');
        return;
      }

      if (isMockMode()) {
        const mockItem: TestimonialItem = {
          id: `mock-testi-${Date.now()}`,
          store_id: user?.store_id || 'mock-store',
          customer_name: cleanName,
          content: cleanContent,
          rating: safeRating,
          is_active: formData.is_active,
          created_at: new Date().toISOString(),
        };
        setTestimonials((prev) => [mockItem, ...prev]);
        closeModal();
        showToast('Testimoni berhasil ditambahkan!', 'success');
        return;
      }

      const { data, error } = await supabase
        .from('testimonials')
        .insert([
          {
            store_id: user!.store_id,
            customer_name: cleanName,
            content: cleanContent,
            rating: safeRating,
            is_active: formData.is_active,
          },
        ])
        .select()
        .single();

      if (error) {
        showToast(`Gagal menambah testimoni: ${error.message}`, 'error');
        return;
      }

      setTestimonials((prev) => [data as TestimonialItem, ...prev]);
      closeModal();
      showToast('Testimoni berhasil ditambahkan!', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (item: TestimonialItem) => {
    const nextActive = item.is_active === false;

    if (!isMockMode()) {
      const { error } = await supabase
        .from('testimonials')
        .update({ is_active: nextActive })
        .eq('id', item.id);

      if (error) {
        showToast(`Gagal mengubah status: ${error.message}`, 'error');
        return;
      }
    }

    setTestimonials((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_active: nextActive } : row))
    );
    showToast(
      nextActive ? 'Testimoni ditampilkan di etalase.' : 'Testimoni disembunyikan dari etalase.',
      'info'
    );
  };

  const handleDelete = async (id: string) => {
    const confirmed = await askConfirm({
      title: 'Hapus Testimoni?',
      message: 'Testimoni ini akan dihapus secara permanen dari etalase toko Anda.',
      confirmText: 'Hapus Permanen',
      variant: 'danger',
    });
    if (!confirmed) return;

    if (!isMockMode()) {
      const { error } = await supabase.from('testimonials').delete().eq('id', id);
      if (error) {
        showToast('Gagal menghapus testimoni.', 'error');
        return;
      }
    }

    setTestimonials((prev) => prev.filter((t) => t.id !== id));
    showToast('Testimoni dihapus.', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Testimoni Pelanggan
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Simpan cuplikan ulasan WhatsApp pelanggan untuk ditampilkan pada etalase toko Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {settings.storeSlug && (
            <Link
              href={`/${settings.storeSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 hover:border-primary-300 hover:text-primary-700 rounded-xl font-bold text-sm transition-colors shadow-2xs"
            >
              Lihat di Etalase
              <ExternalLink className="w-4 h-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Testimoni
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Testimoni</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
            <MessageSquareQuote className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tampil di Etalase</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.active}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Rata-Rata Rating</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.avg} / 5</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
        </div>
      </div>

      {/* Main List Card */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden min-h-[380px] flex flex-col">
        {testimonials.length > 0 && (
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-gray-50/60 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama pelanggan atau isi testimoni..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-primary-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value as typeof ratingFilter)}
                aria-label="Filter berdasarkan rating"
                className="px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-bold text-gray-700 outline-none focus:border-primary-500"
              >
                <option value="all">Semua Rating</option>
                <option value="5">5 Bintang</option>
                <option value="4">4 Bintang</option>
                <option value="low">1–3 Bintang</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                aria-label="Filter berdasarkan status tampil"
                className="px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm font-bold text-gray-700 outline-none focus:border-primary-500"
              >
                <option value="all">Semua Status</option>
                <option value="active">Tampil ({stats.active})</option>
                <option value="hidden">Disembunyikan ({stats.total - stats.active})</option>
              </select>
            </div>
          </div>
        )}

        <div className="p-4 sm:p-6 flex-1 flex flex-col">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-16">
              <Loader2 className="w-9 h-9 text-primary-500 animate-spin mb-3" />
              <p className="text-sm text-gray-500 font-medium">Memuat testimoni...</p>
            </div>
          ) : filteredTestimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTestimonials.map((t) => {
                const isHidden = t.is_active === false;
                const safeRating = Math.min(5, Math.max(1, Number(t.rating) || 5));
                return (
                  <div
                    key={t.id}
                    className={`rounded-2xl p-4 border transition-all flex flex-col ${
                      isHidden
                        ? 'bg-gray-50 border-gray-200 opacity-75'
                        : 'bg-[#DCF8C6] border-green-200 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-green-900 truncate">
                          {t.customer_name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isHidden
                                ? 'bg-white text-gray-500 border-gray-200'
                                : 'bg-white/80 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {isHidden ? 'Disembunyikan' : 'Tampil di Etalase'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(t)}
                          title={isHidden ? 'Tampilkan di Etalase' : 'Sembunyikan'}
                          className="p-1.5 text-gray-500 hover:text-amber-700 hover:bg-white/80 rounded-lg transition-colors"
                        >
                          {isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(t)}
                          title="Edit Testimoni"
                          className="p-1.5 text-gray-500 hover:text-primary-700 hover:bg-white/80 rounded-lg transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t.id)}
                          aria-label={`Hapus testimoni dari ${t.customer_name}`}
                          title="Hapus Testimoni"
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-gray-800 font-medium mb-4 leading-relaxed">
                      &ldquo;{t.content}&rdquo;
                    </p>

                    <div className="flex items-center justify-between mt-auto pt-2 border-t border-black/5">
                      <div className="flex gap-0.5">
                        {Array.from({ length: safeRating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <span className="text-[10px] font-bold">
                          {new Date(t.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : testimonials.length > 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-14 text-center">
              <Search className="w-9 h-9 text-gray-300 mb-3" />
              <h3 className="text-base font-extrabold text-gray-900 mb-1">
                Tidak Ada Testimoni yang Cocok
              </h3>
              <p className="text-sm text-gray-500 font-medium mb-4">
                Coba ubah kata kunci pencarian atau reset filter bintang.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setRatingFilter('all');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 bg-gray-50 border border-gray-100 rounded-2xl flex items-center justify-center mb-4">
                <MessageSquareQuote className="w-8 h-8 text-gray-300" />
              </div>
              <h3 className="text-lg font-extrabold text-gray-900 mb-1.5">Belum Ada Testimoni</h3>
              <p className="text-sm text-gray-500 max-w-sm mb-6 font-medium">
                Catat cuplikan chat kepuasan pelanggan Anda di sini agar muncul sebagai ulasan pembeli di halaman toko.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 px-5 py-3 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Tambah Testimoni Pertama
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Tambah / Edit Testimoni */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900">
                {editingId ? 'Edit Testimoni' : 'Input Chat Testimoni'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              {!editingId && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    Contoh Cepat (Opsional):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TESTIMONIAL_STARTER_SNIPPETS.map((snippet) => (
                      <button
                        key={snippet.label}
                        type="button"
                        onClick={() =>
                          setFormData({
                            customer_name: snippet.customer_name,
                            content: snippet.content,
                            rating: snippet.rating,
                            is_active: true,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition-colors"
                      >
                        {snippet.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Nama Pelanggan
                </label>
                <input
                  type="text"
                  required
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  placeholder="Misal: Kak Budi (Jakarta)"
                  className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-bold text-gray-700">Isi Pesan (Testimoni)</label>
                  <span className="text-[11px] font-bold text-gray-400">
                    {formData.content.length}/400
                  </span>
                </div>
                <textarea
                  required
                  rows={4}
                  maxLength={400}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Salin pesan pujian pelanggan dari WhatsApp di sini..."
                  className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900 text-sm resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormData({ ...formData, rating: star })}
                        className={`p-1.5 rounded-lg border transition-all ${
                          formData.rating >= star
                            ? 'bg-amber-50 border-amber-200 text-amber-500'
                            : 'bg-gray-50 border-gray-100 text-gray-300'
                        }`}
                      >
                        <Star className={`w-5 h-5 ${formData.rating >= star ? 'fill-amber-400' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer select-none pt-5">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 accent-primary-600 rounded"
                  />
                  <span className="text-xs font-bold text-gray-700">Tampilkan di etalase</span>
                </label>
              </div>

              <div className="pt-3 flex gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-5 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Testimoni'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
