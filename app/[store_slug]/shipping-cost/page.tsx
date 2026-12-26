"use client";

import { useState, useEffect, use } from 'react';
import { MapPin, Truck, Loader2, Search, ArrowLeft, Info } from 'lucide-react';
import { createClient } from '../../../lib/supabase/client';
import Link from 'next/link';

const formatRupiah = (number: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

export default function ShippingCostPage({ params }: { params: Promise<{ store_slug: string }> }) {
  const { store_slug } = use(params);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [storeData, setStoreData] = useState<any>(null);
  
  const [provinces, setProvinces] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<number | null>(null);
  const [selectedCity, setSelectedCity] = useState<number | null>(null);
  const [loadingRegions, setLoadingRegions] = useState(false);
  const [loadingRates, setLoadingRates] = useState(false);
  const [availableRates, setAvailableRates] = useState<any[]>([]);
  
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
    const fetchData = async () => {
      setLoading(true);
      // Fetch Store Origin
      const { data: store } = await supabase
        .from('stores')
        .select('id, store_name, origin_city_id, origin_province_id')
        .eq('slug', store_slug)
        .maybeSingle();
      
      if (store) setStoreData(store);

      // Fetch Provinces
      const { data: provData } = await supabase.from('provinces').select('*').order('name');
      if (provData) setProvinces(provData);
      
      setLoading(false);
    };
    fetchData();
  }, [store_slug, supabase]);

  useEffect(() => {
    const fetchCities = async () => {
      if (selectedProvince) {
        setLoadingRegions(true);
        const { data } = await supabase
          .from('cities')
          .select('*')
          .eq('province_id', selectedProvince)
          .order('name');
        if (data) setCities(data);
        setLoadingRegions(false);
      }
    };
    fetchCities();
  }, [selectedProvince, supabase]);

  const handleCheckRates = async () => {
    if (!storeData?.origin_city_id || !selectedCity) return;
    
    setLoadingRates(true);
    const { data } = await supabase
      .from('global_shipping_rates')
      .select('*, cities!global_shipping_rates_dest_city_id_fkey(name)')
      .eq('origin_city_id', storeData.origin_city_id)
      .eq('dest_city_id', selectedCity);
    
    setAvailableRates(data || []);
    setLoadingRates(false);
  };

  if (!mounted) return null;

  return (
    <div className="max-w-xl mx-auto px-2 py-4 space-y-6">
      <Link
        href={`/${store_slug}`}
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary-600 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Kembali ke Toko
      </Link>

      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">Cek Estimasi Ongkir</h1>
        <p className="text-sm text-gray-500 font-medium mt-1">Perkirakan ongkos kirim per kilogram sebelum checkout via WhatsApp.</p>
      </div>

      <div className="w-full space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
            <p className="text-gray-500 font-medium">Memuat data wilayah...</p>
          </div>
        ) : (
          <>
            {/* Store Origin Info */}
            <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 flex gap-4 items-center">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                <Truck className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-primary-600 uppercase tracking-widest mb-0.5">Pengiriman Dari</p>
                <p className="text-sm font-extrabold text-gray-900">{storeData?.store_name || 'Toko'}</p>
                <p className="text-xs text-gray-500 font-medium italic">Gudang: {storeData?.origin_city_id ? 'Tersedia' : 'Lokasi belum diatur'}</p>
              </div>
            </div>

            {/* Destination Selection */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-5">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-5 h-5 text-primary-500" />
                <h2 className="text-sm font-extrabold text-gray-900">Tujuan Pengiriman</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-extrabold text-gray-400 uppercase tracking-widest mb-2">Pilih Provinsi</label>
                  <select
                    value={selectedProvince || ''}
                    onChange={(e) => {
                      setSelectedProvince(Number(e.target.value));
                      setSelectedCity(null);
                      setAvailableRates([]);
                    }}
                    className="w-full bg-gray-50 border border-gray-100 rounded-2xl p-3.5 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                  >
                    <option value="">Pilih Provinsi</option>
                    {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-gray-400 uppercase tracking-widest mb-2">Pilih Kota/Kabupaten</label>
                  <select
                    value={selectedCity || ''}
                    onChange={(e) => {
                      setSelectedCity(Number(e.target.value));
                      setAvailableRates([]);
                    }}
                    disabled={!selectedProvince || loadingRegions}
                    className="w-full bg-gray-50 border border-gray-100 rounded-2xl p-3.5 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none transition-all disabled:opacity-50"
                  >
                    <option value="">{loadingRegions ? 'Memuat...' : 'Pilih Kota'}</option>
                    {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <button
                  onClick={handleCheckRates}
                  disabled={!storeData?.origin_city_id || !selectedCity || loadingRates}
                  className="w-full bg-gray-900 text-white py-4 rounded-2xl font-bold hover:bg-black transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loadingRates ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                  {!storeData?.origin_city_id ? 'Lokasi Gudang Belum Diatur Toko' : 'Cek Tarif Sekarang'}
                </button>
              </div>
            </div>

            {/* Results */}
            {availableRates.length > 0 ? (
              <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest ml-2">Hasil Estimasi (Per KG)</h3>
                {availableRates.map((rate, idx) => (
                  <div key={idx} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center justify-between shadow-sm hover:border-primary-200 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center">
                        <Truck className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-gray-900">{rate.courier_name} {rate.service_name}</p>
                        <p className="text-[10px] text-gray-500 font-medium">Estimasi {rate.min_days}-{rate.max_days} hari</p>
                      </div>
                    </div>
                    <p className="text-primary-600 font-black text-base">{formatRupiah(rate.cost_per_kg)}</p>
                  </div>
                ))}
              </div>
            ) : selectedCity && !loadingRates ? (
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 text-center animate-in fade-in duration-500">
                <p className="text-sm font-bold text-amber-700">Maaf, data tarif ke kota tujuan belum tersedia di sistem kami.</p>
                <p className="text-xs text-amber-600 mt-1">Silakan langsung hubungi seller untuk biaya pengiriman manual.</p>
              </div>
            ) : null}

            {/* Footer Note */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-3">
              <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed text-blue-700 font-medium">
                <span className="font-bold block mb-1">PENTING:</span>
                Harga di atas adalah estimasi per kilogram. Biaya akhir mungkin berbeda tergantung dimensi paket atau promo toko. Hubungi seller sebelum membayar.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
