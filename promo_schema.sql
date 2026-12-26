-- Tabel Promo Codes
CREATE TABLE IF NOT EXISTS public.promo_codes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value INTEGER NOT NULL CHECK (discount_value > 0),
    min_order_amount INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraint agar satu toko tidak memiliki kode promo ganda yang sama
    UNIQUE(store_id, code)
);

-- RLS Policies
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

-- Policy: Admin/Seller bisa CRUD promo milik tokonya sendiri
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

-- Policy: Publik (pembeli anonim) bisa membaca promo aktif
DROP POLICY IF EXISTS "Public can read active promo codes" ON public.promo_codes;
CREATE POLICY "Public can read active promo codes" 
ON public.promo_codes FOR SELECT 
USING (is_active = true);
