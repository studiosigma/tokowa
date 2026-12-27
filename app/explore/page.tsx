import type { Metadata } from 'next';
import { createClient } from '../../lib/supabase/server';
import { isSupabaseConfigured } from '../../lib/env';
import ExploreClient, {
  type ExploreCityOption,
  type ExploreStoreItem,
} from '../../components/ExploreClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Explore Toko & Kuliner Terdekat — TokoWA',
  description:
    'Temukan toko online UMKM dan kuliner terdekat di sekitar Anda. Pesan langsung lewat WhatsApp tanpa biaya komisi.',
};

const MOCK_CITIES: ExploreCityOption[] = [
  { id: 1, name: 'Jakarta Pusat', type: 'Kota' },
  { id: 6, name: 'Bandung', type: 'Kota' },
  { id: 16, name: 'Yogyakarta', type: 'Kota' },
  { id: 22, name: 'Surabaya', type: 'Kota' },
];

const MOCK_STORES: ExploreStoreItem[] = [
  {
    id: 'mock-1',
    store_name: 'Kedai Dapur Umi',
    slug: 'demo-toko',
    store_description: 'Sambal rumahan, rendang, dan lauk siap saji.',
    logo_url: '',
    is_verified: true,
    store_category: 'Kuliner & Minuman',
    area_label: 'Menteng',
    table_ordering_enabled: true,
    origin_city_id: 1,
    city_name: 'Jakarta Pusat',
    province_name: 'DKI Jakarta',
    product_count: 14,
    distance_km: null,
  },
];

export default async function ExplorePage() {
  if (!isSupabaseConfigured()) {
    return <ExploreClient initialStores={MOCK_STORES} cities={MOCK_CITIES} />;
  }

  const supabase = await createClient();
  const [storesRes, citiesRes] = await Promise.all([
    supabase.rpc('explore_stores', {
      p_lat: null,
      p_lng: null,
      p_city_id: null,
      p_category: null,
      p_search: null,
    }),
    supabase.from('cities').select('id, name, type').order('name'),
  ]);

  const initialStores = Array.isArray(storesRes.data)
    ? (storesRes.data as ExploreStoreItem[])
    : [];
  const cities = Array.isArray(citiesRes.data)
    ? (citiesRes.data as ExploreCityOption[])
    : [];

  return <ExploreClient initialStores={initialStores} cities={cities} />;
}
