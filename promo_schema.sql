-- Tabel Promo Codes
CREATE TABLE public.promo_codes (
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
CREATE POLICY "Sellers can manage their promo codes" 
ON public.promo_codes FOR ALL 
USING (store_id = (SELECT store_id FROM public.users WHERE id = auth.uid()));

-- Policy: Publik (pembeli anonim) bisa membaca promo aktif
CREATE POLICY "Public can read active promo codes" 
ON public.promo_codes FOR SELECT 
USING (is_active = true);
