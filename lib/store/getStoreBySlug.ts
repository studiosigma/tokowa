import { cache } from 'react';
import { createClient } from '../supabase/server';
import { isSupabaseConfigured } from '../env';
import type { DayOperatingHours } from '../operatingHours';

export interface PublicStoreSummary {
  id: string;
  store_name: string;
  slug: string;
  whatsapp_number: string;
  store_description: string | null;
  message_template: string | null;
  logo_url: string | null;
  is_active: boolean;
  is_verified: boolean;
  theme_color: string | null;
  font_family: string | null;
  announcement_text: string | null;
  origin_province_id: number | null;
  origin_city_id: number | null;
  table_ordering_enabled: boolean;
  table_count: number;
  store_category?: string | null;
  operating_hours?: DayOperatingHours[] | null;
}

export const getStoreBySlug = cache(
  async (storeSlug: string): Promise<PublicStoreSummary | null> => {
    if (!isSupabaseConfigured()) return null;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('stores')
      .select(
        'id, store_name, slug, whatsapp_number, store_description, message_template, logo_url, is_active, is_verified, theme_color, font_family, announcement_text, origin_province_id, origin_city_id, table_ordering_enabled, table_count, store_category, operating_hours'
      )
      .eq('slug', storeSlug)
      .maybeSingle();

    if (error || !data) return null;
    return data as PublicStoreSummary;
  }
);
