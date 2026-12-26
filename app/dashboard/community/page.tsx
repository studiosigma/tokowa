"use client";

import { useState } from 'react';
import { 
  MessageCircle, 
  Users, 
  Zap, 
  ShieldCheck, 
  Heart, 
  TrendingUp, 
  Sparkles,
  ChevronDown,
  Gift,
  Award,
  X
} from 'lucide-react';

const stats = [
  { label: 'Member Aktif', value: '850+', icon: Users, color: 'text-blue-500', bg: 'bg-blue-50' },
  { label: 'Tips Dibagikan', value: '2.4k', icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-50' },
  { label: 'Event Bulanan', value: '4+', icon: Award, color: 'text-purple-500', bg: 'bg-purple-50' },
];

const faqs = [
  {
    question: 'Apakah grup ini gratis?',
    answer: 'Ya! Komunitas TokoWA 100% gratis untuk seluruh merchant yang sudah mendaftar dan menggunakan platform kami.'
  },
  {
    question: 'Siapa saja yang ada di dalam grup?',
    answer: 'Grup ini berisi sesama seller, mentor bisnis, dan juga tim internal TokoWA yang siap membantu kendala teknis Anda.'
  },
  {
    question: 'Bolehkah saya promosi produk di grup?',
    answer: 'Tentu! Kami memiliki sesi khusus "Jumat Berkah" di mana semua member dipersilakan mempromosikan produk mereka untuk saling melariskan.'
  }
];

export default function CommunityPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const communityLink = "https://chat.whatsapp.com/HIVUdeJLBR5G0uVRLpqhPF";

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-10">
      {/* Header Section */}
      <div className="text-center max-w-2xl mx-auto pt-8">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-50 text-primary-600 font-black text-[10px] uppercase tracking-widest mb-6 border border-primary-100">
          <Sparkles className="w-3.5 h-3.5" />
          Eksklusif Merchant TokoWA
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight mb-4">
          Lebih Cepat Sukses <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-500">
            Jualan Bareng-Bareng
          </span>
        </h1>
        <p className="text-gray-500 text-lg font-medium leading-relaxed">
          Tinggalkan cara lama berjuang sendirian. Bergabunglah dengan ratusan pebisnis online lainnya, bagikan strategi, dan tingkatkan omzet toko Anda.
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-white border border-gray-100 rounded-3xl p-6 flex items-center gap-5 shadow-sm hover:shadow-md transition-shadow">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${stat.bg}`}>
                <Icon className={`w-7 h-7 ${stat.color}`} />
              </div>
              <div>
                <p className="text-3xl font-black text-gray-900 tracking-tight">{stat.value}</p>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main CTA Card */}
      <div className="relative bg-gradient-to-br from-gray-900 to-black rounded-[2.5rem] p-8 md:p-12 overflow-hidden shadow-2xl flex flex-col md:flex-row items-center gap-8 md:gap-12">
        {/* Abstract Background Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/20 rounded-full blur-[80px] -mr-20 -mt-20 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 rounded-full blur-[80px] -ml-20 -mb-20 pointer-events-none"></div>

        <div className="relative z-10 flex-1 text-center md:text-left">
          <h2 className="text-3xl font-black text-white mb-4 tracking-tight">
            Grup WhatsApp Premium
          </h2>
          <p className="text-gray-400 text-sm md:text-base leading-relaxed mb-8 max-w-lg mx-auto md:mx-0">
            Dapatkan update fitur lebih awal, akses ke mentor bisnis, template copywriting, dan relasi supplier tangan pertama. Semua langsung di genggaman Anda.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
            <a 
              href={communityLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#25D366] hover:bg-[#16A34A] text-white rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-lg shadow-primary-500/30 active:scale-95 group"
            >
              <MessageCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
              Gabung Grup WA
            </a>
            <button 
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-bold text-sm transition-all backdrop-blur-sm border border-white/10"
            >
              Lihat Aturan Grup
            </button>
          </div>
        </div>

        {/* Floating Icons Graphic */}
        <div className="relative z-10 w-full md:w-auto flex justify-center">
          <div className="relative w-48 h-48">
            <div className="absolute inset-0 bg-primary-500/20 rounded-full blur-2xl animate-pulse"></div>
            <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 flex items-center justify-center shadow-2xl animate-bounce" style={{ animationDelay: '0ms', animationDuration: '3s' }}>
              <Heart className="w-8 h-8 text-red-400 fill-red-400/20" />
            </div>
            <div className="absolute bottom-4 left-0 w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 flex items-center justify-center shadow-2xl animate-bounce" style={{ animationDelay: '500ms', animationDuration: '4s' }}>
              <Zap className="w-10 h-10 text-amber-400 fill-amber-400/20" />
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-primary-500 rounded-[2rem] border-4 border-gray-900 flex items-center justify-center shadow-2xl z-20">
              <MessageCircle className="w-12 h-12 text-white fill-white/20" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-8">
        {/* Benefits List */}
        <div>
          <h3 className="text-2xl font-black text-gray-900 mb-8 tracking-tight">Kenapa Harus Gabung?</h3>
          <div className="space-y-4">
             {[
               { icon: Zap, title: 'Update Kilat & Beta Access', desc: 'Jadilah yang pertama mencoba fitur AI dan otomasi terbaru dari TokoWA sebelum rilis ke publik.', color: 'text-amber-500', bg: 'bg-amber-50' },
               { icon: ShieldCheck, title: 'Sharing Supplier Terpercaya', desc: 'Temukan relasi supplier tangan pertama dari sesama member komunitas dengan review jujur.', color: 'text-blue-500', bg: 'bg-blue-50' },
               { icon: Gift, title: 'Bagi-Bagi Template & Aset', desc: 'Dapatkan template copywriting gratis, preset desain, hingga strategi pricing yang terbukti works.', color: 'text-purple-500', bg: 'bg-purple-50' },
             ].map((benefit, i) => (
               <div key={i} className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm flex gap-5 hover:border-primary-200 transition-all hover:shadow-md group">
                  <div className={`${benefit.bg} p-4 rounded-2xl shrink-0 h-fit transition-transform group-hover:scale-110`}>
                     <benefit.icon className={`w-6 h-6 ${benefit.color}`} />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-gray-900 mb-1">{benefit.title}</h4>
                    <p className="text-sm text-gray-500 font-medium leading-relaxed">{benefit.desc}</p>
                  </div>
               </div>
             ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div>
          <h3 className="text-2xl font-black text-gray-900 mb-8 tracking-tight">Pertanyaan Populer</h3>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className={`bg-white border rounded-3xl transition-all duration-300 overflow-hidden ${openFaq === i ? 'border-primary-500 shadow-md ring-4 ring-primary-50' : 'border-gray-100 shadow-sm hover:border-gray-300'}`}>
                <button 
                  className="w-full text-left px-6 py-5 flex items-center justify-between"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-bold text-gray-900 pr-4">{faq.question}</span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 shrink-0 ${openFaq === i ? 'rotate-180 text-primary-500' : ''}`} />
                </button>
                <div className={`px-6 transition-all duration-300 ease-in-out ${openFaq === i ? 'pb-5 max-h-40 opacity-100' : 'max-h-0 opacity-0 pb-0'}`}>
                  <p className="text-sm text-gray-500 font-medium leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 bg-emerald-50 border border-emerald-100 rounded-3xl p-6 flex items-start gap-4">
             <MessageCircle className="w-6 h-6 text-[#16A34A] shrink-0 mt-0.5" />
             <div>
               <h4 className="font-bold text-emerald-950 text-sm mb-1">Butuh Bantuan Teknis Khusus?</h4>
               <p className="text-xs text-emerald-800 font-medium mb-3">Tim support kami siap membantu masalah spesifik toko Anda.</p>
               <a
                 href={communityLink}
                 target="_blank"
                 rel="noopener noreferrer"
                 className="inline-block text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-white border border-emerald-200 px-4 py-2 rounded-xl hover:bg-emerald-100 transition-colors shadow-sm"
               >
                 Hubungi CS via Grup
               </a>
             </div>
          </div>
        </div>
      </div>

      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowRulesModal(false)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-lg font-extrabold text-gray-900">Aturan Komunitas TokoWA</h3>
              <button onClick={() => setShowRulesModal(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2.5 text-sm text-gray-600 font-medium list-disc pl-5">
              <li>Saling menghormati sesama merchant dan mentor di dalam grup.</li>
              <li>Dilarang mengirim spam, tautan mencurigakan, atau konten SARA/penipuan.</li>
              <li>Promosi produk toko diperbolehkan khusus pada sesi Jumat Berkah.</li>
              <li>Gunakan bahasa yang sopan saat bertanya atau berdiskusi kendala toko.</li>
            </ul>
            <button
              onClick={() => setShowRulesModal(false)}
              className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-black transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
