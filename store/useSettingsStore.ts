import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_OPERATING_HOURS, DayOperatingHours } from '@/lib/operatingHours';

interface StoreSettings {
  storeName: string;
  storeSlug: string;
  storeDescription: string;
  whatsappNumber: string;
  isActive: boolean;
  checkoutClicks: number;
  messageTemplate: string;
  logoUrl?: string;
  isVerified?: boolean;
  themeColor?: string;
  fontFamily?: string;
  originProvinceId?: number;
  originCityId?: number;
  announcementText?: string;
  tableOrderingEnabled?: boolean;
  tableCount?: number;
  storeCategory?: string;
  areaLabel?: string;
  isDiscoverable?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  operatingHours?: DayOperatingHours[];
}

interface SettingsState {
  settings: StoreSettings;
  updateSettings: (newSettings: Partial<StoreSettings>) => void;
  incrementCheckoutClick: () => void;
  toggleStoreStatus: () => void;
}

export const DEFAULT_TEMPLATE = `*Pesanan Baru via Website*

------------------------------
[ITEMS_LIST]
------------------------------
*Total: [TOTAL]*

Mohon diproses, terima kasih!`;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: {
        storeName: 'Mock Store',
        storeSlug: 'demo-toko',
        storeDescription: '',
        whatsappNumber: '6281234567890',
        isActive: true,
        checkoutClicks: 18, // Default analytics mock
        messageTemplate: DEFAULT_TEMPLATE,
        logoUrl: '',
        isVerified: false,
        themeColor: '#22c55e',
        fontFamily: 'Inter',
        originProvinceId: 11, // Default Jakarta
        originCityId: 1, // Jakarta Pusat
        announcementText: '🚚 Gratis Ongkir se-Jawa dengan minimal belanja Rp200rb | ⚡ Flash Sale sedang berlangsung!',
        tableOrderingEnabled: false,
        tableCount: 10,
        storeCategory: 'Umum',
        areaLabel: '',
        isDiscoverable: false,
        latitude: null,
        longitude: null,
        operatingHours: DEFAULT_OPERATING_HOURS,
      },
      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),
      incrementCheckoutClick: () => set((state) => ({
        settings: { ...state.settings, checkoutClicks: state.settings.checkoutClicks + 1 }
      })),
      toggleStoreStatus: () => set((state) => ({
        settings: { ...state.settings, isActive: !state.settings.isActive }
      })),
    }),
    {
      name: 'tokowa-settings-store',
    }
  )
);
