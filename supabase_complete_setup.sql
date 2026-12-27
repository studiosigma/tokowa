-- ============================================================
-- TokoWA Complete Production Database Setup (All-in-One)
-- Aman dijalankan pada project Supabase baru maupun lama (idempotent).
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- 1. Wilayah & Ongkir Dasar (Provinces, Cities, Shipping Rates)
CREATE TABLE IF NOT EXISTS public.provinces (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.cities (
  id SERIAL PRIMARY KEY,
  province_id INTEGER REFERENCES public.provinces(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS public.global_shipping_rates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  origin_city_id INTEGER REFERENCES public.cities(id),
  dest_city_id INTEGER REFERENCES public.cities(id),
  courier_name VARCHAR(50),
  service_name VARCHAR(50),
  cost_per_kg BIGINT DEFAULT 0,
  min_days INTEGER,
  max_days INTEGER,
  UNIQUE(origin_city_id, dest_city_id, courier_name, service_name)
);

INSERT INTO public.provinces (id, name) VALUES
(1, 'Aceh'), (2, 'Sumatera Utara'), (3, 'Sumatera Barat'), (4, 'Riau'), (5, 'Kepulauan Riau'),
(6, 'Jambi'), (7, 'Sumatera Selatan'), (8, 'Bangka Belitung'), (9, 'Bengkulu'), (10, 'Lampung'),
(11, 'DKI Jakarta'), (12, 'Jawa Barat'), (13, 'Banten'), (14, 'Jawa Tengah'), (15, 'DI Yogyakarta'),
(16, 'Jawa Timur'), (17, 'Bali'), (18, 'Nusa Tenggara Barat'), (19, 'Nusa Tenggara Timur'),
(20, 'Kalimantan Barat'), (21, 'Kalimantan Tengah'), (22, 'Kalimantan Selatan'), (23, 'Kalimantan Timur'), (24, 'Kalimantan Utara'),
(25, 'Sulawesi Utara'), (26, 'Gorontalo'), (27, 'Sulawesi Tengah'), (28, 'Sulawesi Barat'), (29, 'Sulawesi Selatan'), (30, 'Sulawesi Tenggara'),
(31, 'Maluku'), (32, 'Maluku Utara'), (33, 'Papua'), (34, 'Papua Barat'), (35, 'Papua Tengah'), (36, 'Papua Pegunungan'), (37, 'Papua Selatan'), (38, 'Papua Barat Daya')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cities (province_id, name, type)
SELECT v.province_id, v.name, v.type
FROM (VALUES
  (11, 'Jakarta Pusat', 'Kota'), (11, 'Jakarta Barat', 'Kota'), (11, 'Jakarta Timur', 'Kota'), (11, 'Jakarta Utara', 'Kota'), (11, 'Jakarta Selatan', 'Kota'),
  (12, 'Bandung', 'Kota'), (12, 'Bogor', 'Kota'), (12, 'Depok', 'Kota'), (12, 'Bekasi', 'Kota'), (12, 'Cimahi', 'Kota'),
  (13, 'Tangerang', 'Kota'), (13, 'Tangerang Selatan', 'Kota'), (13, 'Serang', 'Kota'), (13, 'Cilegon', 'Kota'),
  (14, 'Semarang', 'Kota'), (14, 'Surakarta', 'Kota'), (14, 'Magelang', 'Kota'), (14, 'Salatiga', 'Kota'),
  (15, 'Yogyakarta', 'Kota'), (15, 'Sleman', 'Kabupaten'), (15, 'Bantul', 'Kabupaten'),
  (16, 'Surabaya', 'Kota'), (16, 'Malang', 'Kota'), (16, 'Sidoarjo', 'Kabupaten'), (16, 'Gresik', 'Kabupaten'), (16, 'Kediri', 'Kota'),
  (17, 'Denpasar', 'Kota'), (17, 'Badung', 'Kabupaten'),
  (2, 'Medan', 'Kota'), (2, 'Binjai', 'Kota'),
  (7, 'Palembang', 'Kota'),
  (23, 'Balikpapan', 'Kota'), (23, 'Samarinda', 'Kota'),
  (29, 'Makassar', 'Kota'),
  (25, 'Manado', 'Kota')
) AS v(province_id, name, type)
WHERE NOT EXISTS (SELECT 1 FROM public.cities LIMIT 1);

INSERT INTO public.global_shipping_rates (origin_city_id, dest_city_id, courier_name, service_name, cost_per_kg, min_days, max_days)
VALUES
  (1, 6, 'JNE', 'REG', 11000, 2, 3), (1, 6, 'JNE', 'YES', 22000, 1, 1),
  (1, 22, 'JNE', 'REG', 19000, 2, 4), (1, 22, 'TIKI', 'REG', 18000, 2, 3),
  (1, 29, 'JNE', 'REG', 35000, 3, 5), (1, 34, 'JNE', 'REG', 45000, 4, 6),
  (6, 1, 'JNE', 'REG', 11000, 1, 2), (6, 22, 'JNE', 'REG', 20000, 2, 4),
  (22, 1, 'JNE', 'REG', 19000, 2, 4), (22, 6, 'JNE', 'REG', 20000, 2, 4)
ON CONFLICT DO NOTHING;

-- 2. Tabel Admin & Helper Anti-Recursion RLS
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE EXECUTE ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- 3. Tabel Inti TokoWA
CREATE TABLE IF NOT EXISTS public.stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  store_name VARCHAR(150) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  whatsapp_number VARCHAR(25) NOT NULL,
  store_description TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  message_template TEXT DEFAULT '*Pesanan Baru via Website*
------------------------------
[ITEMS_LIST]
------------------------------
*Total: [TOTAL]*

Mohon diproses, terima kasih!',
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  theme_color VARCHAR(20) DEFAULT '#22c55e',
  font_family VARCHAR(50) DEFAULT 'Inter',
  announcement_text TEXT DEFAULT '🚚 Gratis Ongkir se-Jawa dengan minimal belanja Rp200rb | ⚡ Flash Sale sedang berlangsung!',
  origin_province_id INTEGER REFERENCES public.provinces(id),
  origin_city_id INTEGER REFERENCES public.cities(id),
  table_ordering_enabled BOOLEAN NOT NULL DEFAULT false,
  table_count INTEGER NOT NULL DEFAULT 10,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  store_category VARCHAR(80) NOT NULL DEFAULT 'Umum',
  area_label VARCHAR(120) NOT NULL DEFAULT '',
  is_discoverable BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS store_description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS theme_color VARCHAR(20) DEFAULT '#22c55e',
  ADD COLUMN IF NOT EXISTS font_family VARCHAR(50) DEFAULT 'Inter',
  ADD COLUMN IF NOT EXISTS announcement_text TEXT DEFAULT '🚚 Gratis Ongkir se-Jawa dengan minimal belanja Rp200rb | ⚡ Flash Sale sedang berlangsung!',
  ADD COLUMN IF NOT EXISTS origin_province_id INTEGER REFERENCES public.provinces(id),
  ADD COLUMN IF NOT EXISTS origin_city_id INTEGER REFERENCES public.cities(id),
  ADD COLUMN IF NOT EXISTS table_ordering_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS table_count INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS store_category VARCHAR(80) NOT NULL DEFAULT 'Umum',
  ADD COLUMN IF NOT EXISTS area_label VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_discoverable BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_stores_active_discoverable
  ON public.stores (is_active, is_discoverable)
  WHERE is_active = true AND is_discoverable = true;

CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price BIGINT NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  category VARCHAR(100),
  image_url TEXT,
  weight INTEGER DEFAULT 0,
  unit VARCHAR(50) DEFAULT '',
  discount_price BIGINT,
  discount_until TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS weight INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unit VARCHAR(50) DEFAULT '',
  ADD COLUMN IF NOT EXISTS discount_price BIGINT,
  ADD COLUMN IF NOT EXISTS discount_until TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email_recovery VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.checkout_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  total_price BIGINT NOT NULL DEFAULT 0,
  items_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  log_id UUID REFERENCES public.checkout_logs(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  price_at_checkout BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.promo_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  min_order_amount INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, code)
);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_name VARCHAR(150) NOT NULL,
  content TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.store_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Enable RLS & Policies
ALTER TABLE public.provinces ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read provinces" ON public.provinces;
CREATE POLICY "Public can read provinces" ON public.provinces FOR SELECT USING (true);

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read cities" ON public.cities;
CREATE POLICY "Public can read cities" ON public.cities FOR SELECT USING (true);

ALTER TABLE public.global_shipping_rates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read shipping rates" ON public.global_shipping_rates;
CREATE POLICY "Public can read shipping rates" ON public.global_shipping_rates FOR SELECT USING (true);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins can read admin_users" ON public.admin_users;
DROP POLICY IF EXISTS "Users can read own admin status" ON public.admin_users;
CREATE POLICY "Users can read own admin status"
  ON public.admin_users FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can edit their own store" ON public.stores;
CREATE POLICY "Users can edit their own store"
  ON public.stores FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Public can view active stores by slug" ON public.stores;
CREATE POLICY "Public can view active stores by slug"
  ON public.stores FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Admins can view all stores" ON public.stores;
DROP POLICY IF EXISTS "Admins can update all stores" ON public.stores;
DROP POLICY IF EXISTS "Admins can delete all stores" ON public.stores;
DROP POLICY IF EXISTS "Admins can manage all stores" ON public.stores;
CREATE POLICY "Admins can manage all stores"
  ON public.stores FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage products of their stores" ON public.products;
CREATE POLICY "Users can manage products of their stores"
  ON public.products FOR ALL TO authenticated
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())))
  WITH CHECK (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products"
  ON public.products FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Admins can view all products" ON public.products;
DROP POLICY IF EXISTS "Admins can manage all products" ON public.products;
CREATE POLICY "Admins can manage all products"
  ON public.products FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own profile" ON public.profiles;
CREATE POLICY "Users can manage their own profile"
  ON public.profiles FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

ALTER TABLE public.checkout_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can insert logs" ON public.checkout_logs;
DROP POLICY IF EXISTS "Users can view logs of their stores" ON public.checkout_logs;
CREATE POLICY "Users can view logs of their stores"
  ON public.checkout_logs FOR SELECT TO authenticated
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admins can manage all checkout_logs" ON public.checkout_logs;
CREATE POLICY "Admins can manage all checkout_logs"
  ON public.checkout_logs FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can insert order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can view items of their store logs" ON public.order_items;
CREATE POLICY "Users can view items of their store logs"
  ON public.order_items FOR SELECT TO authenticated
  USING (log_id IN (SELECT id FROM public.checkout_logs WHERE store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid()))));
DROP POLICY IF EXISTS "Admins can manage all order_items" ON public.order_items;
CREATE POLICY "Admins can manage all order_items"
  ON public.order_items FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Sellers can manage their promo codes" ON public.promo_codes;
CREATE POLICY "Sellers can manage their promo codes"
  ON public.promo_codes FOR ALL TO authenticated
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())))
  WITH CHECK (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Public can read active promo codes" ON public.promo_codes;
CREATE POLICY "Public can read active promo codes"
  ON public.promo_codes FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Admins can manage all promo_codes" ON public.promo_codes;
CREATE POLICY "Admins can manage all promo_codes"
  ON public.promo_codes FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view testimonials of active stores" ON public.testimonials;
CREATE POLICY "Public can view testimonials of active stores"
  ON public.testimonials FOR SELECT
  USING (store_id IN (SELECT id FROM public.stores WHERE is_active = true));
DROP POLICY IF EXISTS "Store owners can manage their testimonials" ON public.testimonials;
CREATE POLICY "Store owners can manage their testimonials"
  ON public.testimonials FOR ALL TO authenticated
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())))
  WITH CHECK (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admins can manage all testimonials" ON public.testimonials;
CREATE POLICY "Admins can manage all testimonials"
  ON public.testimonials FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read active announcements" ON public.announcements;
CREATE POLICY "Public can read active announcements"
  ON public.announcements FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;
CREATE POLICY "Admins can manage announcements"
  ON public.announcements FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

ALTER TABLE public.store_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Store owners can manage their notifications" ON public.store_notifications;
CREATE POLICY "Store owners can manage their notifications"
  ON public.store_notifications FOR ALL TO authenticated
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())))
  WITH CHECK (store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.store_notifications;
CREATE POLICY "Admins can manage all notifications"
  ON public.store_notifications FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON public.stores (owner_id);
CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products (store_id);
CREATE INDEX IF NOT EXISTS idx_checkout_logs_store_id ON public.checkout_logs (store_id);
CREATE INDEX IF NOT EXISTS idx_order_items_log_id ON public.order_items (log_id);
CREATE INDEX IF NOT EXISTS idx_promo_codes_store_id ON public.promo_codes (store_id);
CREATE INDEX IF NOT EXISTS idx_testimonials_store_id ON public.testimonials (store_id);
CREATE INDEX IF NOT EXISTS idx_store_notifications_store_id ON public.store_notifications (store_id);

-- 6. Atomic Checkout RPC
CREATE OR REPLACE FUNCTION public.process_whatsapp_checkout(
  p_store_id UUID,
  p_items JSONB,
  p_promo_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_store_active BOOLEAN;
  v_item JSONB;
  v_product_id UUID;
  v_qty INTEGER;
  v_product RECORD;
  v_unit_price BIGINT;
  v_subtotal BIGINT := 0;
  v_total_items INTEGER := 0;
  v_discount BIGINT := 0;
  v_final_total BIGINT := 0;
  v_promo RECORD;
  v_log_id UUID;
BEGIN
  SELECT is_active INTO v_store_active
  FROM public.stores
  WHERE id = p_store_id;

  IF v_store_active IS NULL THEN
    RAISE EXCEPTION 'Toko tidak ditemukan.';
  END IF;

  IF v_store_active IS FALSE THEN
    RAISE EXCEPTION 'Toko sedang libur atau nonaktif dan belum menerima pesanan.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang belanja kosong.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);

    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah pembelian tidak valid.';
    END IF;

    SELECT id, name, price, discount_price, discount_until, stock
    INTO v_product
    FROM public.products
    WHERE id = v_product_id
      AND store_id = p_store_id
      AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan atau sudah tidak tersedia.';
    END IF;

    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Stok untuk produk "%" tidak mencukupi (tersisa %).', v_product.name, v_product.stock;
    END IF;

    IF v_product.discount_price IS NOT NULL
       AND v_product.discount_until IS NOT NULL
       AND v_product.discount_until > now() THEN
      v_unit_price := v_product.discount_price;
    ELSE
      v_unit_price := v_product.price;
    END IF;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_total_items := v_total_items + v_qty;

    UPDATE public.products
    SET stock = stock - v_qty
    WHERE id = v_product_id;
  END LOOP;

  IF p_promo_code IS NOT NULL AND length(trim(p_promo_code)) > 0 THEN
    SELECT *
    INTO v_promo
    FROM public.promo_codes
    WHERE store_id = p_store_id
      AND code = upper(trim(p_promo_code))
      AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Kode promo tidak valid atau sudah kadaluarsa.';
    END IF;

    IF v_subtotal < COALESCE(v_promo.min_order_amount, 0) THEN
      RAISE EXCEPTION 'Minimal belanja untuk promo ini adalah Rp%.', v_promo.min_order_amount;
    END IF;

    IF v_promo.discount_type = 'percentage' THEN
      v_discount := (v_subtotal * v_promo.discount_value) / 100;
    ELSE
      v_discount := v_promo.discount_value;
    END IF;

    IF v_discount > v_subtotal THEN
      v_discount := v_subtotal;
    END IF;
  END IF;

  v_final_total := GREATEST(v_subtotal - v_discount, 0);

  INSERT INTO public.checkout_logs (store_id, total_price, items_count)
  VALUES (p_store_id, v_final_total, v_total_items)
  RETURNING id INTO v_log_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT price, discount_price, discount_until
    INTO v_product
    FROM public.products
    WHERE id = v_product_id;

    IF v_product.discount_price IS NOT NULL
       AND v_product.discount_until IS NOT NULL
       AND v_product.discount_until > now() THEN
      v_unit_price := v_product.discount_price;
    ELSE
      v_unit_price := v_product.price;
    END IF;

    INSERT INTO public.order_items (log_id, product_id, quantity, price_at_checkout)
    VALUES (v_log_id, v_product_id, v_qty, v_unit_price);
  END LOOP;

  RETURN jsonb_build_object(
    'log_id', v_log_id,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'final_total', v_final_total,
    'items_count', v_total_items
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_whatsapp_checkout(UUID, JSONB, TEXT) TO anon, authenticated;

-- 7. Bucket Storage Publik product-images
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
CREATE POLICY "Public read product-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Authenticated users upload own store images" ON storage.objects;
CREATE POLICY "Authenticated users upload own store images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (
      (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
      )
      OR (
        (storage.foldername(name))[1] = 'logos'
        AND (storage.foldername(name))[2] IN (
          SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
        )
      )
      OR (SELECT private.is_admin())
    )
  );

-- 8. Explore Nearby Stores RPC (Privacy-safe Haversine without returning raw coordinates)
CREATE OR REPLACE FUNCTION public.explore_stores(
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_city_id INTEGER DEFAULT NULL,
  p_category TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  store_name VARCHAR,
  slug VARCHAR,
  store_description TEXT,
  logo_url TEXT,
  is_verified BOOLEAN,
  store_category VARCHAR,
  area_label VARCHAR,
  table_ordering_enabled BOOLEAN,
  origin_city_id INTEGER,
  city_name VARCHAR,
  province_name VARCHAR,
  product_count BIGINT,
  distance_km DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    s.id,
    s.store_name,
    s.slug,
    s.store_description,
    s.logo_url,
    s.is_verified,
    s.store_category,
    s.area_label,
    s.table_ordering_enabled,
    s.origin_city_id,
    c.name AS city_name,
    p.name AS province_name,
    (
      SELECT COUNT(*)
      FROM public.products pr
      WHERE pr.store_id = s.id AND pr.is_active = true
    ) AS product_count,
    CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL AND s.latitude IS NOT NULL AND s.longitude IS NOT NULL
      THEN ROUND((
        6371.0 * acos(
          LEAST(1.0, GREATEST(-1.0,
            cos(radians(p_lat)) * cos(radians(s.latitude)) * cos(radians(s.longitude) - radians(p_lng))
            + sin(radians(p_lat)) * sin(radians(s.latitude))
          ))
        )
      )::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km
  FROM public.stores s
  LEFT JOIN public.cities c ON c.id = s.origin_city_id
  LEFT JOIN public.provinces p ON p.id = s.origin_province_id
  WHERE s.is_active = true
    AND s.is_discoverable = true
    AND (p_city_id IS NULL OR s.origin_city_id = p_city_id)
    AND (p_category IS NULL OR p_category = '' OR p_category = 'Semua' OR s.store_category = p_category)
    AND (
      p_search IS NULL
      OR trim(p_search) = ''
      OR s.store_name ILIKE '%' || trim(p_search) || '%'
      OR s.store_description ILIKE '%' || trim(p_search) || '%'
      OR s.area_label ILIKE '%' || trim(p_search) || '%'
      OR COALESCE(c.name, '') ILIKE '%' || trim(p_search) || '%'
    )
  ORDER BY
    distance_km ASC NULLS LAST,
    s.is_verified DESC,
    product_count DESC,
    s.created_at DESC
  LIMIT 100;
$$;

REVOKE EXECUTE ON FUNCTION public.explore_stores(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explore_stores(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, TEXT) TO anon, authenticated;

DROP POLICY IF EXISTS "Authenticated users update own store images" ON storage.objects;
CREATE POLICY "Authenticated users update own store images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
      )
      OR (
        (storage.foldername(name))[1] = 'logos'
        AND (storage.foldername(name))[2] IN (
          SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
        )
      )
      OR (SELECT private.is_admin())
    )
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND (
      (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
      )
      OR (
        (storage.foldername(name))[1] = 'logos'
        AND (storage.foldername(name))[2] IN (
          SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
        )
      )
      OR (SELECT private.is_admin())
    )
  );

-- 8. Explore Nearby Stores RPC (Privacy-safe Haversine without returning raw coordinates)
CREATE OR REPLACE FUNCTION public.explore_stores(
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_city_id INTEGER DEFAULT NULL,
  p_category TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  store_name VARCHAR,
  slug VARCHAR,
  store_description TEXT,
  logo_url TEXT,
  is_verified BOOLEAN,
  store_category VARCHAR,
  area_label VARCHAR,
  table_ordering_enabled BOOLEAN,
  origin_city_id INTEGER,
  city_name VARCHAR,
  province_name VARCHAR,
  product_count BIGINT,
  distance_km DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    s.id,
    s.store_name,
    s.slug,
    s.store_description,
    s.logo_url,
    s.is_verified,
    s.store_category,
    s.area_label,
    s.table_ordering_enabled,
    s.origin_city_id,
    c.name AS city_name,
    p.name AS province_name,
    (
      SELECT COUNT(*)
      FROM public.products pr
      WHERE pr.store_id = s.id AND pr.is_active = true
    ) AS product_count,
    CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL AND s.latitude IS NOT NULL AND s.longitude IS NOT NULL
      THEN ROUND((
        6371.0 * acos(
          LEAST(1.0, GREATEST(-1.0,
            cos(radians(p_lat)) * cos(radians(s.latitude)) * cos(radians(s.longitude) - radians(p_lng))
            + sin(radians(p_lat)) * sin(radians(s.latitude))
          ))
        )
      )::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km
  FROM public.stores s
  LEFT JOIN public.cities c ON c.id = s.origin_city_id
  LEFT JOIN public.provinces p ON p.id = s.origin_province_id
  WHERE s.is_active = true
    AND s.is_discoverable = true
    AND (p_city_id IS NULL OR s.origin_city_id = p_city_id)
    AND (p_category IS NULL OR p_category = '' OR p_category = 'Semua' OR s.store_category = p_category)
    AND (
      p_search IS NULL
      OR trim(p_search) = ''
      OR s.store_name ILIKE '%' || trim(p_search) || '%'
      OR s.store_description ILIKE '%' || trim(p_search) || '%'
      OR s.area_label ILIKE '%' || trim(p_search) || '%'
      OR COALESCE(c.name, '') ILIKE '%' || trim(p_search) || '%'
    )
  ORDER BY
    distance_km ASC NULLS LAST,
    s.is_verified DESC,
    product_count DESC,
    s.created_at DESC
  LIMIT 100;
$$;

REVOKE EXECUTE ON FUNCTION public.explore_stores(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explore_stores(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, TEXT) TO anon, authenticated;

DROP POLICY IF EXISTS "Authenticated users delete own store images" ON storage.objects;
CREATE POLICY "Authenticated users delete own store images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
      )
      OR (
        (storage.foldername(name))[1] = 'logos'
        AND (storage.foldername(name))[2] IN (
          SELECT id::text FROM public.stores WHERE owner_id = (SELECT auth.uid())
        )
      )
      OR (SELECT private.is_admin())
    )
  );

-- 8. Explore Nearby Stores RPC (Privacy-safe Haversine without returning raw coordinates)
CREATE OR REPLACE FUNCTION public.explore_stores(
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_city_id INTEGER DEFAULT NULL,
  p_category TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  store_name VARCHAR,
  slug VARCHAR,
  store_description TEXT,
  logo_url TEXT,
  is_verified BOOLEAN,
  store_category VARCHAR,
  area_label VARCHAR,
  table_ordering_enabled BOOLEAN,
  origin_city_id INTEGER,
  city_name VARCHAR,
  province_name VARCHAR,
  product_count BIGINT,
  distance_km DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    s.id,
    s.store_name,
    s.slug,
    s.store_description,
    s.logo_url,
    s.is_verified,
    s.store_category,
    s.area_label,
    s.table_ordering_enabled,
    s.origin_city_id,
    c.name AS city_name,
    p.name AS province_name,
    (
      SELECT COUNT(*)
      FROM public.products pr
      WHERE pr.store_id = s.id AND pr.is_active = true
    ) AS product_count,
    CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL AND s.latitude IS NOT NULL AND s.longitude IS NOT NULL
      THEN ROUND((
        6371.0 * acos(
          LEAST(1.0, GREATEST(-1.0,
            cos(radians(p_lat)) * cos(radians(s.latitude)) * cos(radians(s.longitude) - radians(p_lng))
            + sin(radians(p_lat)) * sin(radians(s.latitude))
          ))
        )
      )::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km
  FROM public.stores s
  LEFT JOIN public.cities c ON c.id = s.origin_city_id
  LEFT JOIN public.provinces p ON p.id = s.origin_province_id
  WHERE s.is_active = true
    AND s.is_discoverable = true
    AND (p_city_id IS NULL OR s.origin_city_id = p_city_id)
    AND (p_category IS NULL OR p_category = '' OR p_category = 'Semua' OR s.store_category = p_category)
    AND (
      p_search IS NULL
      OR trim(p_search) = ''
      OR s.store_name ILIKE '%' || trim(p_search) || '%'
      OR s.store_description ILIKE '%' || trim(p_search) || '%'
      OR s.area_label ILIKE '%' || trim(p_search) || '%'
      OR COALESCE(c.name, '') ILIKE '%' || trim(p_search) || '%'
    )
  ORDER BY
    distance_km ASC NULLS LAST,
    s.is_verified DESC,
    product_count DESC,
    s.created_at DESC
  LIMIT 100;
$$;

REVOKE EXECUTE ON FUNCTION public.explore_stores(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explore_stores(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, TEXT) TO anon, authenticated;
