"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  MessageCircle,
  Users,
  ShieldCheck,
  ChevronDown,
  X,
  Copy,
  Check,
  Share2,
  QrCode,
  SlidersHorizontal,
  MapPin,
  Bell,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { createClient } from '../../../lib/supabase/client';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useFeedbackStore } from '../../../store/useFeedbackStore';
import { getSiteUrl, isMockMode } from '../../../lib/env';

interface AnnouncementItem {
  id: string;
  content: string;
  created_at: string;
}

const COMMUNITY_LINK = 'https://chat.whatsapp.com/HIVUdeJLBR5G0uVRLpqhPF';

const FAQS = [
  {
    question: 'Apakah grup komunitas ini gratis?',
    answer:
      'Ya. Grup komunitas WhatsApp TokoWA gratis untuk seluruh merchant yang sudah mendaftar.',
  },
  {
    question: 'Apa saja yang dibahas di dalam grup?',
    answer:
      'Diskusi kendala pengaturan toko, berbagi pengalaman antar pemilik UMKM, informasi update fitur baru, serta sesi rutin promosi produk tiap Jumat Berkah.',
  },
  {
    question: 'Apakah boleh mempromosikan link etalase toko di grup?',
    answer:
      'Boleh pada jadwal sesi promosi Jumat Berkah yang diumumkan admin grup agar chat harian tetap kondusif untuk tanya jawab dan diskusi.',
  },
];

export default function CommunityPage() {
  const supabase = createClient();
  const { settings } = useSettingsStore();
  const { showToast } = useFeedbackStore();

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [siteUrl, setSiteUrl] = useState('https://tokowa-cyan.vercel.app');

  useEffect(() => {
    setSiteUrl(getSiteUrl());

    const fetchAnnouncements = async () => {
      if (isMockMode()) return;
      const { data } = await supabase
        .from('announcements')
        .select('id, content, created_at')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(3);

      if (data) setAnnouncements(data as AnnouncementItem[]);
    };
    fetchAnnouncements();
  }, [supabase]);

  const storeName = settings.storeName && settings.storeName !== 'Mock Store'
    ? settings.storeName
    : 'Toko Kami';
  const storeSlug = settings.storeSlug && settings.storeSlug !== 'demo-toko'
    ? settings.storeSlug
    : 'toko-anda';
  const storeLink = `${siteUrl}/${storeSlug}`;

  const copyTemplates = useMemo(
    () => [
      {
        id: 'broadcast-katalog',
        title: 'Broadcast Pelanggan Lama',
        desc: 'Cocok dikirim ke kontak WA pelanggan yang sudah pernah beli sebelumnya.',
        text: `Halo Kak, katalog terbaru ${storeName} sudah bisa dilihat langsung di sini ya:\n${storeLink}\n\nPraktis tinggal pilih menu, atur varian/catatan, dan order otomatis masuk ke WhatsApp kami. Terima kasih!`,
      },
      {
        id: 'status-wa',
        title: 'Caption Status WA & Instagram',
        desc: 'Caption singkat untuk story harian agar pembeli langsung klik link etalase.',
        text: `Lagi buka order hari ini di ${storeName}! Cek menu lengkap beserta stok terbaru di:\n${storeLink}\n\nPesan tanpa antre, langsung terhubung ke WhatsApp.`,
      },
      {
        id: 'meja-qr',
        title: 'Promo Order Meja / Kedai',
        desc: 'Untuk usaha kuliner yang mengaktifkan QR Meja agar pelanggan pesan mandiri.',
        text: `Pesan menu ${storeName} sekarang makin cepat! Tinggal scan QR di meja atau buka:\n${storeLink}\n\nPilih ukuran & catatan pesanan sesuai selera, lalu kirim ke kasir via WA.`,
      },
    ],
    [storeName, storeLink]
  );

  const handleCopyText = (id: string, text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    showToast(`${label} disalin ke clipboard.`, 'success');
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      {/* Header matching TokoWA Merchant UI */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Komunitas Merchant TokoWA
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Wadah diskusi antar pemilik usaha, info pembaruan fitur, dan materi promosi siap pakai.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRulesModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 hover:border-primary-300 hover:text-primary-700 rounded-xl font-bold text-xs sm:text-sm transition-colors self-start sm:self-auto"
        >
          <ShieldCheck className="w-4 h-4 text-primary-600" />
          Tata Tertib Grup
        </button>
      </div>

      {/* Main WhatsApp Community Card */}
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
            <Users className="w-3.5 h-3.5" />
            Grup WhatsApp Resmi Merchant
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
            Diskusi Langsung &amp; Saling Dukung Sesama UMKM
          </h2>
          <p className="text-sm text-gray-600 font-medium leading-relaxed">
            Bergabung ke grup WhatsApp untuk bertanya kendala penggunaan dashboard, mendapatkan pengumuman rilis fitur terbaru TokoWA, dan ikut sesi promosi mingguan setiap Jumat Berkah.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
          <a
            href={COMMUNITY_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#25D366] hover:bg-[#16A34A] text-white rounded-xl font-extrabold text-sm shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Gabung Grup WA
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>
          <button
            type="button"
            onClick={() => handleCopyText('group-link', COMMUNITY_LINK, 'Link grup WA')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl font-bold text-xs transition-colors"
          >
            {copiedId === 'group-link' ? (
              <Check className="w-3.5 h-3.5 text-primary-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedId === 'group-link' ? 'Link Tersalin' : 'Salin Link Grup'}
          </button>
        </div>
      </div>

      {/* Live Announcements from Platform DB (Only shown if active announcements exist) */}
      {announcements.length > 0 && (
        <section className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-emerald-950 flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary-600" />
            Pengumuman Terbaru dari Tim TokoWA
          </h2>
          <div className="space-y-2">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-emerald-100 rounded-xl px-4 py-3 text-sm text-gray-800 font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span>{item.content}</span>
                <span className="text-[11px] font-bold text-gray-400 shrink-0">
                  {new Date(item.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Practical Ready-to-Use Broadcast Templates */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
              Template Promosi Siap Pakai ({storeName})
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 font-medium">
              Teks otomatis memuat link toko Anda (<span className="font-bold text-primary-700">{storeLink}</span>) agar siap disalin ke Status WA atau grup pelanggan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {copyTemplates.map((tpl) => {
            const isCopied = copiedId === tpl.id;
            return (
              <div
                key={tpl.id}
                className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <h3 className="font-extrabold text-gray-900 text-sm sm:text-base">{tpl.title}</h3>
                  <p className="text-xs text-gray-500 font-medium">{tpl.desc}</p>
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-xs text-gray-700 font-medium whitespace-pre-line leading-relaxed">
                    {tpl.text}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => handleCopyText(tpl.id, tpl.text, tpl.title)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Tersalin' : 'Salin Teks'}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(tpl.text)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-colors"
                    title="Bagikan langsung via WhatsApp"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    WA
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Col: Checklist Optimasi + FAQ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-gray-900">Langkah Cepat Tingkatkan Order</h2>
          <div className="space-y-3">
            {[
              {
                icon: SlidersHorizontal,
                title: 'Tambahkan Varian & Catatan Menu',
                desc: 'Berikan opsi Ukuran, Tingkat Gula, atau Dressing di menu Produk agar pembeli lebih nyaman memesan.',
                href: '/dashboard/products',
                cta: 'Atur Produk',
              },
              {
                icon: QrCode,
                title: 'Unduh Katalog PDF & Kartu QR Meja',
                desc: 'Bagikan katalog 2 kolom ke grup WA atau cetak kartu QR meja bernomor untuk pelanggan dine-in.',
                href: '/dashboard/marketing',
                cta: 'Buka Marketing',
              },
              {
                icon: MapPin,
                title: 'Aktifkan Lokasi di Explore UMKM',
                desc: 'Atur kategori usaha, jam operasional, dan koordinat GPS di Pengaturan agar pembeli sekitar mudah menemukan toko Anda.',
                href: '/dashboard/settings',
                cta: 'Atur Pengaturan',
              },
            ].map((guide) => {
              const Icon = guide.icon;
              return (
                <Link
                  key={guide.title}
                  href={guide.href}
                  className="flex items-start gap-3.5 p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-white hover:border-primary-200 transition-all group"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-extrabold text-sm text-gray-900 group-hover:text-primary-700">
                      {guide.title}
                    </p>
                    <p className="text-xs text-gray-500 font-medium mt-0.5 leading-relaxed">
                      {guide.desc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-primary-600 shrink-0 self-center">
                    {guide.cta}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-gray-900">Tanya Jawab Komunitas</h2>
          <div className="space-y-2.5">
            {FAQS.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={faq.question}
                  className={`border rounded-xl transition-colors ${
                    isOpen ? 'border-primary-300 bg-primary-50/20' : 'border-gray-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                  >
                    <span className="font-bold text-sm text-gray-900">{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-primary-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-4 pb-3.5 text-xs sm:text-sm text-gray-600 font-medium leading-relaxed">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal Aturan Grup */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
            onClick={() => setShowRulesModal(false)}
          />
          <div className="relative bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-lg font-extrabold text-gray-900">Tata Tertib Komunitas TokoWA</h3>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2.5 text-sm text-gray-600 font-medium list-disc pl-5">
              <li>Saling menghormati sesama merchant dan peserta diskusi di dalam grup.</li>
              <li>Dilarang mengirim spam, tautan mencurigakan, atau konten penipuan/SARA.</li>
              <li>Promosi produk toko diperbolehkan sesuai jadwal sesi Jumat Berkah dari admin.</li>
              <li>Sampaikan pertanyaan kendala toko dengan jelas beserta nama/link etalase agar cepat dibantu.</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="w-full py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-black transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
