import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: string | number;
  name: string;
  price: number;
  image: string;
  weight: number;
  quantity: number;
  stock: number;
}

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
  addToCart: (product: Omit<CartItem, 'quantity'>, options?: { openDrawer?: boolean }) => void;
  removeFromCart: (id: string | number) => void;
  updateQuantity: (id: string | number, quantity: number) => void;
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
        set((state) => {
          const existingItem = state.items.find((item) => item.id === product.id);
          let nextItems: CartItem[];

          if (existingItem) {
            if (existingItem.quantity >= existingItem.stock) {
              return shouldOpenDrawer ? { ...state, isDrawerOpen: true } : state;
            }
            nextItems = state.items.map((item) =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            );
          } else {
            nextItems = [...state.items, { ...product, quantity: 1 }];
          }

          return {
            ...syncStoreCart(state, nextItems),
            isDrawerOpen: shouldOpenDrawer ? true : state.isDrawerOpen,
          };
        });
      },

      removeFromCart: (id) => {
        set((state) => {
          const nextItems = state.items.filter((item) => item.id !== id);
          return syncStoreCart(state, nextItems);
        });
      },

      updateQuantity: (id, quantity) => {
        if (quantity < 1) {
          get().removeFromCart(id);
          return;
        }
        set((state) => {
          const nextItems = state.items.map((item) =>
            item.id === id
              ? { ...item, quantity: Math.min(quantity, item.stock) }
              : item
          );
          return syncStoreCart(state, nextItems);
        });
      },

      decrementOrRemove: (id) => {
        const existing = get().items.find((item) => item.id === id);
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
