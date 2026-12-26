-- ============================================================
-- TokoWA Bug Fixes, Missing Tables/Columns & Security Migration
-- Jalankan script ini di Supabase SQL Editor pada project TokoWA Anda.
-- Aman dijalankan berulang kali (idempotent).
-- ============================================================

-- 1. Pastikan kolom-kolom tambahan pada stores & products tersedia
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS store_description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS theme_color VARCHAR(20) DEFAULT '#22c55e',
  ADD COLUMN IF NOT EXISTS font_family VARCHAR(50) DEFAULT 'Inter',
  ADD COLUMN IF NOT EXISTS announcement_text TEXT DEFAULT '🚚 Gratis Ongkir se-Jawa dengan minimal belanja Rp200rb | ⚡ Flash Sale sedang berlangsung!';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS weight INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unit VARCHAR(50) DEFAULT '',
  ADD COLUMN IF NOT EXISTS discount_price BIGINT,
  ADD COLUMN IF NOT EXISTS discount_until TIMESTAMPTZ;

-- 2. Buat tabel testimonials jika belum ada (dipakai oleh /dashboard/testimonials & TestimonialSlider)
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_name VARCHAR(150) NOT NULL,
  content TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view testimonials of active stores" ON public.testimonials;
CREATE POLICY "Public can view testimonials of active stores"
  ON public.testimonials FOR SELECT
  USING (
    store_id IN (SELECT id FROM public.stores WHERE is_active = true)
  );

DROP POLICY IF EXISTS "Store owners can manage their testimonials" ON public.testimonials;
CREATE POLICY "Store owners can manage their testimonials"
  ON public.testimonials FOR ALL
  TO authenticated
  USING (
    store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid()))
  );

-- 3. Perbaiki policy admin_users agar tidak memicu infinite recursion (42P17)
DROP POLICY IF EXISTS "Only admins can read admin_users" ON public.admin_users;
CREATE POLICY "Users can read own admin status"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Helper non-exposed untuk cek status admin di RLS policy lain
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

-- 4. Pastikan policy promo_codes valid dan menggunakan stores.owner_id
DROP POLICY IF EXISTS "Sellers can manage their promo codes" ON public.promo_codes;
CREATE POLICY "Sellers can manage their promo codes"
  ON public.promo_codes FOR ALL
  TO authenticated
  USING (
    store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    store_id IN (SELECT id FROM public.stores WHERE owner_id = (SELECT auth.uid()))
  );

-- 5. Amankan tabel wilayah & ongkir dengan RLS read-only untuk publik
DO $$
BEGIN
  IF to_regclass('public.provinces') IS NOT NULL THEN
    ALTER TABLE public.provinces ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can read provinces" ON public.provinces;
    CREATE POLICY "Public can read provinces" ON public.provinces FOR SELECT USING (true);
  END IF;

  IF to_regclass('public.cities') IS NOT NULL THEN
    ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can read cities" ON public.cities;
    CREATE POLICY "Public can read cities" ON public.cities FOR SELECT USING (true);
  END IF;

  IF to_regclass('public.global_shipping_rates') IS NOT NULL THEN
    ALTER TABLE public.global_shipping_rates ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can read shipping rates" ON public.global_shipping_rates;
    CREATE POLICY "Public can read shipping rates" ON public.global_shipping_rates FOR SELECT USING (true);
  END IF;
END $$;

-- 6. Index pada foreign key untuk performa query & RLS
CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON public.stores (owner_id);
CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products (store_id);
CREATE INDEX IF NOT EXISTS idx_checkout_logs_store_id ON public.checkout_logs (store_id);
CREATE INDEX IF NOT EXISTS idx_order_items_log_id ON public.order_items (log_id);
CREATE INDEX IF NOT EXISTS idx_promo_codes_store_id ON public.promo_codes (store_id);
CREATE INDEX IF NOT EXISTS idx_testimonials_store_id ON public.testimonials (store_id);
CREATE INDEX IF NOT EXISTS idx_store_notifications_store_id ON public.store_notifications (store_id);

-- 7. Atomic Checkout RPC (Mengatasi error RLS saat pembeli mengurangi stok & mencegah manipulasi harga)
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
  -- Validasi toko aktif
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

  -- Validasi & kunci stok produk secara atomik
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

  -- Validasi kode promo bila ada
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

  -- Catat log checkout
  INSERT INTO public.checkout_logs (store_id, total_price, items_count)
  VALUES (p_store_id, v_final_total, v_total_items)
  RETURNING id INTO v_log_id;

  -- Catat detail item pesanan dengan harga aktual server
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

-- 8. Perluas akses RLS Super Admin agar mode Impersonasi ("Login As") berfungsi penuh
DROP POLICY IF EXISTS "Admins can manage all products" ON public.products;
CREATE POLICY "Admins can manage all products"
  ON public.products FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can manage all checkout_logs" ON public.checkout_logs;
CREATE POLICY "Admins can manage all checkout_logs"
  ON public.checkout_logs FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can manage all order_items" ON public.order_items;
CREATE POLICY "Admins can manage all order_items"
  ON public.order_items FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can manage all promo_codes" ON public.promo_codes;
CREATE POLICY "Admins can manage all promo_codes"
  ON public.promo_codes FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can manage all testimonials" ON public.testimonials;
CREATE POLICY "Admins can manage all testimonials"
  ON public.testimonials FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- 9. Bucket Storage product-images & policy akses per tenant
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
CREATE POLICY "Public read product-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Authenticated users upload own store images" ON storage.objects;
CREATE POLICY "Authenticated users upload own store images"
  ON storage.objects FOR INSERT
  TO authenticated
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

DROP POLICY IF EXISTS "Authenticated users update own store images" ON storage.objects;
CREATE POLICY "Authenticated users update own store images"
  ON storage.objects FOR UPDATE
  TO authenticated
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

DROP POLICY IF EXISTS "Authenticated users delete own store images" ON storage.objects;
CREATE POLICY "Authenticated users delete own store images"
  ON storage.objects FOR DELETE
  TO authenticated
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

GRANT EXECUTE ON FUNCTION public.process_whatsapp_checkout(UUID, JSONB, TEXT) TO anon, authenticated;
