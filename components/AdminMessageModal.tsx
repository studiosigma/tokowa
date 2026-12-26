"use client";

import { useState, useEffect } from 'react';
import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import type { AdminStoreRecord } from '../lib/admin';

interface AdminMessageModalProps {
  store: AdminStoreRecord | null;
  sending: boolean;
  onClose: () => void;
  onSubmit: (title: string, message: string) => Promise<void>;
}

const MESSAGE_TEMPLATES = [
  {
    label: 'Lengkapi Produk',
    title: 'Tips Lengkapi Katalog Toko',
    message:
      'Halo Kak! Yuk tambahkan foto produk yang jelas dan pilih kota asal di Pengaturan agar pembeli bisa langsung cek ongkir sebelum checkout ke WhatsApp.',
  },
  {
    label: 'Toko Terverifikasi',
    title: 'Selamat, Toko Anda Terverifikasi',
    message:
      'Toko Anda kini memiliki lencana Terverifikasi di TokoWA. Terus bagikan tautan etalase Anda di media sosial dan status WhatsApp.',
  },
];

/** Shared modal for sending direct admin notifications to a merchant store. */
export default function AdminMessageModal({
  store,
  sending,
  onClose,
  onSubmit,
}: AdminMessageModalProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setTitle('');
    setMessage('');
  }, [store?.id]);

  if (!store) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await onSubmit(title.trim(), message.trim());
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
        onClick={sending ? undefined : onClose}
      />
      <div className="relative bg-white border border-gray-100 rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-gray-900 truncate">
                Kirim Notifikasi ke Toko
              </h3>
              <p className="text-xs font-medium text-gray-500 truncate">
                Tujuan: <span className="font-bold text-gray-800">{store.store_name}</span> (/{store.slug})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-[11px] font-bold text-gray-400">Template cepat:</span>
          {MESSAGE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                setTitle(tpl.title);
                setMessage(tpl.message);
              }}
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-primary-50 text-gray-600 hover:text-primary-700 transition-colors"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Judul Pesan
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misal: Foto produk belum muncul"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Isi Pesan
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis informasi atau bantuan untuk pemilik toko..."
              rows={4}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 transition-all resize-none"
              required
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="flex-1 bg-gray-100 text-gray-700 hover:bg-gray-200 font-bold py-2.5 rounded-xl text-sm transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={sending || !title.trim() || !message.trim()}
              className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm transition-colors shadow-sm shadow-primary-600/20 flex justify-center items-center gap-2"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Kirim Notifikasi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
