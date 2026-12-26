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
        .order('created_at', { ascending: false });
      
      if (data) setTestimonials(data);
      setLoading(false);
    };
    fetchTestimonials();
  }, [storeId, supabase]);

  if (loading || testimonials.length === 0) return null;

  return (
    <div className="mt-12 mb-8">
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="bg-green-500 p-2 rounded-xl shadow-lg shadow-green-500/20">
          <Star className="w-5 h-5 text-white fill-white" />
        </div>
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight italic">Apa Kata Mereka?</h2>
          <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Real Customer Feedbacks</p>
        </div>
      </div>

      <div className="flex overflow-x-auto gap-4 pb-6 px-2 hide-scrollbar snap-x">
        {testimonials.map((t) => (
          <div key={t.id} className="min-w-[280px] md:min-w-[320px] snap-center">
            {/* WA Style Header */}
            <div className="flex items-center gap-2 mb-2 ml-2">
               <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
                  <User className="w-4 h-4 text-gray-400" />
               </div>
               <p className="text-xs font-black text-gray-700">{t.customer_name}</p>
            </div>

            {/* Chat Bubble */}
            <div className="relative bg-[#DCF8C6] border border-green-200/50 rounded-2xl rounded-tl-none p-4 shadow-md shadow-green-900/5">
              <p className="text-sm text-gray-800 font-medium leading-relaxed mb-3 italic">
                &ldquo;{t.content}&rdquo;
              </p>
              
              <div className="flex items-center justify-between mt-2">
                <div className="flex gap-0.5">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-2.5 h-2.5 fill-yellow-500 text-yellow-500" />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 opacity-60">
                   <span className="text-[10px] font-bold text-gray-500">
                     {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                   </span>
                   <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                </div>
              </div>

              {/* Chat Triangle */}
              <div className="absolute top-0 -left-2 w-0 h-0 border-t-[0px] border-t-transparent border-r-[12px] border-r-[#DCF8C6] border-b-[12px] border-b-transparent"></div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex items-center justify-center gap-1.5 mt-2 opacity-30">
        <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
        <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
        <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
      </div>
    </div>
  );
}
