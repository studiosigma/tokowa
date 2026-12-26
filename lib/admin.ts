import type { User } from '../store/useAuthStore';

export interface AdminStoreRecord {
  id: string;
  store_name: string;
  slug: string;
  whatsapp_number: string;
  store_description: string;
  logo_url: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  owner_id: string;
  product_count?: number;
  order_count?: number;
  order_revenue?: number;
}

export interface AdminAnnouncementRecord {
  id: string;
  content: string;
  is_active: boolean;
  created_at: string;
}

/** Format numeric amount into Indonesian Rupiah without decimals. */
export function formatAdminRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount || 0);
}

/** Build auth and settings payloads for merchant dashboard impersonation. */
export function buildImpersonationPayloads(store: AdminStoreRecord): {
  user: User;
  settings: {
    storeName: string;
    storeSlug: string;
    storeDescription: string;
    whatsappNumber: string;
    isActive: boolean;
    logoUrl: string;
  };
} {
  return {
    user: {
      id: store.owner_id,
      email: `${store.slug}@tokowa.id`,
      is_setup_complete: true,
      isAdmin: false,
      store_id: store.id,
    },
    settings: {
      storeName: store.store_name,
      storeSlug: store.slug,
      storeDescription: store.store_description || '',
      whatsappNumber: store.whatsapp_number,
      isActive: store.is_active,
      logoUrl: store.logo_url || '',
    },
  };
}
