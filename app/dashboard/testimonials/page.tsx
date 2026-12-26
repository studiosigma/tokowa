"use client";

import { useState, useEffect } from 'react';
import { Plus, Trash2, X, MessageSquareQuote, Loader2, Star, CheckCheck } from 'lucide-react';
import { createClient } from '../../../lib/supabase/client';
import { useAuthStore } from '../../../store/useAuthStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { isMockMode } from '../../../lib/env';

export default function TestimonialsPage() {
  const { user } = useAuthStore();
  const { showToast, askConfirm } = useFeedbackStore();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    customer_name: '',
    content: '',
    rating: 5
  });

  useEffect(() => {
    const fetchTestimonials = async () => {
      if (!user?.store_id || isMockMode()) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const { data } = await supabase
        .from('testimonials')
        .select('*')
        .eq('store_id', user.store_id)
        .order('created_at', { ascending: false });

      if (data) setTestimonials(data);
      setLoading(false);
    };
    fetchTestimonials();
  }, [user?.store_id, supabase]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.store_id && !isMockMode()) return;

    if (isMockMode()) {
      const mockItem = {
        id: `mock-testi-${Date.now()}`,
        store_id: user?.store_id || 'mock-store',
        customer_name: formData.customer_name,
        content: formData.content,
        rating: formData.rating,
        created_at: new Date().toISOString(),
      };
      setTestimonials([mockItem, ...testimonials]);
      setIsAddModalOpen(false);
      setFormData({ customer_name: '', content: '', rating: 5 });
      showToast('Testimoni berhasil ditambahkan!', 'success');
      return;
    }

    const { data, error } = await supabase
      .from('testimonials')
      .insert([{
        store_id: user!.store_id,
        customer_name: formData.customer_name,
        content: formData.content,
        rating: formData.rating
      }])
      .select()
      .single();

    if (error) {
      showToast(`Gagal menambah testimoni: ${error.message}`, 'error');
      return;
    }

    setTestimonials([data, ...testimonials]);
    setIsAddModalOpen(false);
    setFormData({ customer_name: '', content: '', rating: 5 });
    showToast('Testimoni berhasil ditambahkan!', 'success');
  };

  const handleDelete = async (id: string) => {
    const confirmed = await askConfirm({
      title: 'Hapus Testimoni?',
      message: 'Testimoni ini akan dihapus dari halaman toko Anda.',
      confirmText: 'Hapus',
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
    setTestimonials(testimonials.filter(t => t.id !== id));
    showToast('Testimoni dihapus.', 'info');
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Testimoni Pelanggan</h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">Kumpulkan bukti kepuasan pelanggan untuk meningkatkan kepercayaan pembeli baru.</p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Testimoni
        </button>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden min-h-[400px] flex flex-col p-4 sm:p-6">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
            <p className="text-gray-500 font-medium">Memuat testimoni...</p>
          </div>
        ) : testimonials.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.id} className="relative bg-[#DCF8C6] border border-green-200 rounded-2xl p-4 shadow-sm group flex flex-col">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <p className="text-xs font-black text-green-800 uppercase tracking-wider">{t.customer_name}</p>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    aria-label={`Hapus testimoni dari ${t.customer_name}`}
                    title="Hapus Testimoni"
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-gray-800 font-medium mb-3 leading-relaxed">&ldquo;{t.content}&rdquo;</p>
                <div className="flex items-center justify-between mt-auto">
                  <div className="flex gap-0.5">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-gray-500 font-bold uppercase">Selesai</span>
                    <CheckCheck className="w-3 h-3 text-blue-500" />
                  </div>
                </div>
                {/* Chat Triangle */}
                <div className="absolute top-4 -right-2 w-0 h-0 border-t-[8px] border-t-transparent border-l-[12px] border-l-[#DCF8C6] border-b-[8px] border-b-transparent"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <MessageSquareQuote className="w-10 h-10 text-gray-200" />
            </div>
            <h3 className="text-lg font-extrabold text-gray-900 mb-2">Belum Ada Testimoni</h3>
            <p className="text-gray-500 max-w-sm mb-8 font-medium">Input chat-chat seru dari pelanggan Anda di sini agar toko makin terpercaya.</p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition shadow-lg shadow-primary-500/20"
            >
              <Plus className="w-5 h-5" />
              Tambah Testimoni Pertama
            </button>
          </div>
        )}
      </div>

      {/* Modal Tambah Testimoni */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-xl font-extrabold text-gray-900">Input Chat Testimoni</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Nama Pelanggan</label>
                <input
                  type="text"
                  required
                  value={formData.customer_name}
                  onChange={e => setFormData({ ...formData, customer_name: e.target.value })}
                  placeholder="Misal: Kak Budi (Jakarta)"
                  className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Isi Pesan (Testimoni)</label>
                <textarea
                  required
                  rows={4}
                  value={formData.content}
                  onChange={e => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Ketik isi chat pelanggan di sini..."
                  className="w-full border-gray-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 p-3 bg-gray-50 border outline-none font-medium text-gray-900 resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      className={`p-2 rounded-lg border transition-all ${formData.rating >= star ? 'bg-yellow-50 border-yellow-200 text-yellow-500' : 'bg-gray-50 border-gray-100 text-gray-300'}`}
                    >
                      <Star className={`w-6 h-6 ${formData.rating >= star ? 'fill-yellow-500' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 px-5 py-3 border border-gray-300 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 transition-all shadow-lg active:scale-95"
                >
                  Simpan Testimoni
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
