"use client";

import { useEffect, useState } from 'react';
import { createClient } from '../lib/supabase/client';
import { Star, CheckCheck, User } from 'lucide-react';

export default function TestimonialSlider({ storeId }: { storeId: string }) {
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchTestimonials = async () => {
      const { data } = await supabase
        .from('testimonials')
        .select('*')
        .eq('store_id', storeId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (data) setTestimonials(data);
      setLoading(false);
    };
    fetchTestimonials();
  }, [storeId, supabase]);

  if (loading || testimonials.length === 0) return null;

  const avgRating = (
    testimonials.reduce((sum, item) => sum + Math.min(5, Math.max(1, Number(item.rating) || 5)), 0) /
    testimonials.length
  ).toFixed(1);

  return (
    <section className="mt-12 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className="bg-primary-600 p-2 rounded-xl shadow-sm">
            <Star className="w-5 h-5 text-white fill-white" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Ulasan Pembeli</h2>
            <p className="text-xs text-gray-500 font-medium">
              Pengalaman pelanggan yang sudah berbelanja di toko ini
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-extrabold text-amber-800">
          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
          <span>{avgRating} / 5</span>
          <span className="text-amber-600 font-semibold">({testimonials.length} ulasan)</span>
        </div>
      </div>

      <div className="flex overflow-x-auto gap-4 pb-4 px-2 hide-scrollbar snap-x">
        {testimonials.map((t) => {
          const safeRating = Math.min(5, Math.max(1, Number(t.rating) || 5));
          return (
            <div key={t.id} className="min-w-[270px] sm:min-w-[300px] max-w-[320px] snap-center">
              <div className="flex items-center gap-2 mb-2 ml-1">
                <div className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200 overflow-hidden">
                  <User className="w-3.5 h-3.5 text-gray-500" />
                </div>
                <p className="text-xs font-extrabold text-gray-700 truncate">{t.customer_name}</p>
              </div>

              <div className="bg-[#DCF8C6] border border-green-200/80 rounded-2xl rounded-tl-none p-4 shadow-xs">
                <p className="text-sm text-gray-800 font-medium leading-relaxed mb-3">
                  &ldquo;{t.content}&rdquo;
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {Array.from({ length: safeRating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-500" />
                    ))}
                  </div>
                  <div className="flex items-center gap-1 opacity-70">
                    <span className="text-[10px] font-bold text-gray-500">
                      {new Date(t.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
