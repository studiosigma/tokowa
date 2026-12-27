import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SelectedCartVariant, buildCartItemKey } from '@/lib/variants';

export interface CartItem {
  id: string | number;
  cartKey?: string;
  name: string;
  price: number;
  image: string;
  weight: number;
  quantity: number;
  stock: number;
  selectedVariants?: SelectedCartVariant[];
  note?: string;
}

export const getCartItemKey = (
  item: Pick<CartItem, 'id' | 'cartKey' | 'selectedVariants' | 'note'>
): string => item.cartKey || buildCartItemKey(item.id, item.selectedVariants, item.note);

const matchesCartTarget = (item: CartItem, target: string | number): boolean => {
  const targetStr = String(target);
  return getCartItemKey(item) === targetStr || (!item.cartKey && String(item.id) === targetStr);
};

const sumProductQuantity = (
  items: CartItem[],
  productId: string | number,
  excludeKey?: string
): number => {
  return items.reduce((sum, item) => {
    if (String(item.id) !== String(productId)) return sum;
    if (excludeKey && getCartItemKey(item) === excludeKey) return sum;
    return sum + item.quantity;
  }, 0);
};

interface CartState {
  items: CartItem[];
  cartsByStore: Record<string, CartItem[]>;
  tableNumberByStore: Record<string, string>;
  orderModeByStore: Record<string, 'dine-in' | 'delivery'>;
  activeStoreSlug: string;
  isDrawerOpen: boolean;
  setActiveStore: (storeSlug: string) => void;
  setStoreTableNumber: (storeSlug: string, tableNumber: string) => void;
  setStoreOrderMode: (storeSlug: string, mode: 'dine-in' | 'delivery') => void;
  addToCart: (
    product: Omit<CartItem, 'quantity'> & { quantity?: number },
    options?: { openDrawer?: boolean }
  ) => void;
  removeFromCart: (id: string | number) => void;
  updateQuantity: (id: string | number, quantity: number) => void;
  updateItemNote: (id: string | number, note: string) => void;
  decrementOrRemove: (id: string | number) => void;
  toggleDrawer: () => void;
  openDrawer: () => void;
  getTotalPrice: () => number;
  getTotalItems: () => number;
  getTotalWeight: () => number;
  clearCart: () => void;
}

const syncStoreCart = (
  state: CartState,
  nextItems: CartItem[]
): Pick<CartState, 'items' | 'cartsByStore'> => {
  if (!state.activeStoreSlug) {
    return { items: nextItems, cartsByStore: state.cartsByStore };
  }
  return {
    items: nextItems,
    cartsByStore: {
      ...state.cartsByStore,
      [state.activeStoreSlug]: nextItems,
    },
  };
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      cartsByStore: {},
      tableNumberByStore: {},
      orderModeByStore: {},
      activeStoreSlug: '',
      isDrawerOpen: false,

      setStoreTableNumber: (storeSlug, tableNumber) => {
        if (!storeSlug) return;
        set((state) => ({
          tableNumberByStore: {
            ...state.tableNumberByStore,
            [storeSlug]: tableNumber,
          },
        }));
      },

      setStoreOrderMode: (storeSlug, mode) => {
        if (!storeSlug) return;
        set((state) => ({
          orderModeByStore: {
            ...state.orderModeByStore,
            [storeSlug]: mode,
          },
        }));
      },

      setActiveStore: (storeSlug) => {
        if (!storeSlug) return;
        set((state) => {
          if (state.activeStoreSlug === storeSlug) return state;

          const updatedMap = { ...state.cartsByStore };
          if (state.activeStoreSlug) {
            updatedMap[state.activeStoreSlug] = state.items;
          }

          return {
            activeStoreSlug: storeSlug,
            cartsByStore: updatedMap,
            items: updatedMap[storeSlug] || [],
            isDrawerOpen: false,
          };
        });
      },

      addToCart: (product, options) => {
        const shouldOpenDrawer = options?.openDrawer ?? false;
        const addQty = Math.max(1, product.quantity || 1);
        const key =
          product.cartKey ||
          buildCartItemKey(product.id, product.selectedVariants, product.note);

        set((state) => {
          const totalUsedForProduct = sumProductQuantity(state.items, product.id);
          const availableStock = Math.max(0, (product.stock || 0) - totalUsedForProduct);

          if (availableStock <= 0) {
            return shouldOpenDrawer ? { ...state, isDrawerOpen: true } : state;
          }

          const qtyToAdd = Math.min(addQty, availableStock);
          const existingItem = state.items.find(
            (item) => getCartItemKey(item) === key
          );

          let nextItems: CartItem[];
          if (existingItem) {
            nextItems = state.items.map((item) =>
              getCartItemKey(item) === key
                ? {
                    ...item,
                    price: product.price,
                    stock: product.stock,
                    selectedVariants: product.selectedVariants,
                    note: product.note,
                    cartKey: key,
                    quantity: item.quantity + qtyToAdd,
                  }
                : item
            );
          } else {
            const { quantity: _ignored, ...rest } = product;
            nextItems = [
              ...state.items,
              {
                ...rest,
                cartKey: key,
                quantity: qtyToAdd,
              },
            ];
          }

          return {
            ...syncStoreCart(state, nextItems),
            isDrawerOpen: shouldOpenDrawer ? true : state.isDrawerOpen,
          };
        });
      },

      removeFromCart: (id) => {
        set((state) => {
          const nextItems = state.items.filter((item) => !matchesCartTarget(item, id));
          return syncStoreCart(state, nextItems);
        });
      },

      updateQuantity: (id, quantity) => {
        if (quantity < 1) {
          get().removeFromCart(id);
          return;
        }
        set((state) => {
          const targetItem = state.items.find((item) => matchesCartTarget(item, id));
          if (!targetItem) return state;

          const targetKey = getCartItemKey(targetItem);
          const otherQty = sumProductQuantity(state.items, targetItem.id, targetKey);
          const maxForLine = Math.max(0, targetItem.stock - otherQty);
          const clampedQty = Math.min(quantity, maxForLine);

          if (clampedQty < 1) {
            const nextItems = state.items.filter((item) => !matchesCartTarget(item, id));
            return syncStoreCart(state, nextItems);
          }

          const nextItems = state.items.map((item) =>
            matchesCartTarget(item, id)
              ? { ...item, quantity: clampedQty }
              : item
          );
          return syncStoreCart(state, nextItems);
        });
      },

      updateItemNote: (id, note) => {
        set((state) => {
          const trimmed = note.trim().slice(0, 200);
          const targetIndex = state.items.findIndex((item) => matchesCartTarget(item, id));
          if (targetIndex === -1) return state;

          const current = state.items[targetIndex];
          const nextKey = buildCartItemKey(current.id, current.selectedVariants, trimmed);
          const duplicateIndex = state.items.findIndex(
            (item, idx) => idx !== targetIndex && getCartItemKey(item) === nextKey
          );

          let nextItems: CartItem[];
          if (duplicateIndex !== -1) {
            const dup = state.items[duplicateIndex];
            nextItems = state.items
              .map((item, idx) =>
                idx === duplicateIndex
                  ? { ...dup, quantity: dup.quantity + current.quantity }
                  : item
              )
              .filter((_, idx) => idx !== targetIndex);
          } else {
            nextItems = state.items.map((item, idx) =>
              idx === targetIndex
                ? {
                    ...item,
                    note: trimmed || undefined,
                    cartKey: nextKey,
                  }
                : item
            );
          }

          return syncStoreCart(state, nextItems);
        });
      },

      decrementOrRemove: (id) => {
        const existing = get().items.find((item) => matchesCartTarget(item, id));
        if (!existing) return;
        if (existing.quantity <= 1) {
          get().removeFromCart(id);
        } else {
          get().updateQuantity(id, existing.quantity - 1);
        }
      },

      toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),
      openDrawer: () => set({ isDrawerOpen: true }),

      getTotalPrice: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotalWeight: () => {
        return get().items.reduce((total, item) => total + (item.weight || 0) * item.quantity, 0);
      },

      clearCart: () => {
        set((state) => syncStoreCart(state, []));
      },
    }),
    {
      name: 'tokowa-cart-storage',
      partialize: (state) => ({
        items: state.items,
        cartsByStore: state.cartsByStore,
        tableNumberByStore: state.tableNumberByStore,
        orderModeByStore: state.orderModeByStore,
        activeStoreSlug: state.activeStoreSlug,
      }),
    }
  )
);
