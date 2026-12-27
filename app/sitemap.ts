import type { MetadataRoute } from 'next';
import { getSiteUrl, isSupabaseConfigured } from '../lib/env';
import { createClient } from '../lib/supabase/server';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const routes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: stores } = await supabase
        .from('stores')
        .select('slug, created_at')
        .eq('is_active', true)
        .limit(500);

      if (stores) {
        stores.forEach((store) => {
          routes.push({
            url: `${baseUrl}/${store.slug}`,
            lastModified: store.created_at ? new Date(store.created_at) : new Date(),
            changeFrequency: 'daily',
            priority: 0.8,
          });
        });
      }
    } catch {
      // ignore during offline/build without DB reachability
    }
  }

  return routes;
}
