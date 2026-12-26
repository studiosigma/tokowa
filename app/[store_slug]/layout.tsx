import Header from '../../components/Header';
import Footer from '../../components/Footer';
import FloatingCart from '../../components/FloatingCart';
import CartDrawer from '../../components/CartDrawer';
import BottomNav from '../../components/BottomNav';
import StoreThemeWrapper from '../../components/StoreThemeWrapper';
import { getStoreBySlug } from '../../lib/store/getStoreBySlug';
import { ReactNode } from 'react';

export default async function StoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ store_slug: string }>;
}) {
  const { store_slug } = await params;
  const storeData = await getStoreBySlug(store_slug);

  return (
    <StoreThemeWrapper
      themeColor={storeData?.theme_color}
      fontFamily={storeData?.font_family}
    >
      <Header storeSlug={store_slug} initialStore={storeData} />
      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <Footer storeSlug={store_slug} initialStore={storeData} />
      {/* Bottom safe-area spacing for mobile bottom nav */}
      <div className="h-24 md:hidden"></div>
      <FloatingCart />
      <CartDrawer storeSlug={store_slug} initialStore={storeData} />
      <BottomNav storeSlug={store_slug} initialStore={storeData} />
    </StoreThemeWrapper>
  );
}
