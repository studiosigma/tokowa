import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ProductVariantGroup } from '@/lib/variants';

export interface Product {
  id: string;
  store_id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  image_url: string;
  description: string;
  weight: number;
  unit?: string;
  discount_price?: number | null;
  discount_until?: string | null;
  is_active?: boolean;
  variants?: ProductVariantGroup[] | null;
  allow_item_note?: boolean;
  sold_count?: number;
}

interface ProductState {
  products: Product[];
  tenantCategories: Record<string, string[]>;
  addProduct: (product: Product) => void;
  bulkAddProducts: (products: Product[]) => void;
  setProducts: (products: Product[]) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  addCategory: (storeId: string, category: string) => void;
  removeCategory: (storeId: string, category: string) => void;
}

export const useProductStore = create<ProductState>()(
  persist(
    (set) => ({
      products: [],
      tenantCategories: {},
      setProducts: (products) => set({ products }),
      addProduct: (product) => set((state) => ({ products: [product, ...state.products] })),
      bulkAddProducts: (newProducts) => set((state) => ({ products: [...newProducts, ...state.products] })),
      updateProduct: (updatedProduct) => set((state) => ({
        products: state.products.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
      })),
      deleteProduct: (id) => set((state) => ({
        products: state.products.filter((p) => p.id !== id)
      })),
      addCategory: (storeId, category) => set((state) => {
        const currentCategories = state.tenantCategories[storeId] || ['Sayuran', 'Buah', 'Daging'];
        if (currentCategories.includes(category)) return state;
        return {
          tenantCategories: {
            ...state.tenantCategories,
            [storeId]: [...currentCategories, category]
          }
        };
      }),
      removeCategory: (storeId, category) => set((state) => {
        const currentCategories = state.tenantCategories[storeId] || ['Sayuran', 'Buah', 'Daging'];
        return {
          tenantCategories: {
            ...state.tenantCategories,
            [storeId]: currentCategories.filter((c) => c !== category)
          }
        };
      }),
    }),
    {
      name: 'tokowa-product-store',
    }
  )
);
