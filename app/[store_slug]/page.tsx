import { createClient } from '../../lib/supabase/server';
import { getStoreBySlug } from '../../lib/store/getStoreBySlug';
import { getSiteUrl } from '../../lib/env';
import StorefrontClient from '../../components/StorefrontClient';
import { Store as StoreIcon } from 'lucide-react';
import { Metadata } from 'next';

export async function generateMetadata(
  { params }: { params: Promise<{ store_slug: string }> }
): Promise<Metadata> {
  const resolvedParams = await params;
  const store = await getStoreBySlug(resolvedParams.store_slug);

  if (!store) {
    return { title: 'Toko Tidak Ditemukan - TokoWA' };
  }

  return {
    title: `${store.store_name} | Katalog Produk - TokoWA`,
    description:
      store.store_description ||
      `Katalog produk resmi dari ${store.store_name}. Belanja mudah via WhatsApp.`,
    metadataBase: new URL(getSiteUrl()),
    openGraph: {
      title: `${store.store_name} | Toko Online WhatsApp`,
      description:
        store.store_description ||
        `Katalog produk resmi dari ${store.store_name}.`,
      images: store.logo_url
        ? [{ url: store.logo_url, width: 800, height: 800, alt: store.store_name }]
        : [],
      type: 'website',
      siteName: 'TokoWA',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${store.store_name} | TokoWA`,
      description:
        store.store_description ||
        `Katalog produk resmi dari ${store.store_name}.`,
      images: store.logo_url ? [store.logo_url] : [],
    },
  };
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ store_slug: string }>;
}) {
  const resolvedParams = await params;
  const store = await getStoreBySlug(resolvedParams.store_slug);

  if (!store) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-center px-6">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
          <StoreIcon className="w-10 h-10 text-gray-400" />
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">
          Toko Tidak Ditemukan
        </h2>
        <p className="text-gray-600 max-w-sm">
          Maaf, toko yang Anda cari tidak terdaftar atau sudah tidak aktif.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: productsData } = await supabase
    .from('products')
    .select('*')
    .eq('store_id', store.id)
    .eq('is_active', true);

  const initialProducts = productsData || [];

  return <StorefrontClient storeData={store} initialProducts={initialProducts} />;
}
