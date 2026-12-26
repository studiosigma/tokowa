-- 1. Add Flash Sale columns to Products table
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS discount_price BIGINT,
ADD COLUMN IF NOT EXISTS discount_until TIMESTAMPTZ;

-- 2. Ensure Promo Codes table exists (in case it wasn't created)
CREATE TABLE IF NOT EXISTS public.promo_codes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value INTEGER NOT NULL CHECK (discount_value > 0),
    min_order_amount INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(store_id, code)
);

-- 3. Fix RLS Policies for Promo Codes
-- First, drop the old policy if it exists (the one referencing public.users)
DROP POLICY IF EXISTS "Sellers can manage their promo codes" ON public.promo_codes;

-- Enable RLS
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

-- Create the correct policy
CREATE POLICY "Sellers can manage their promo codes" 
ON public.promo_codes FOR ALL 
USING (
  store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
);

-- Policy for Public to read active promo codes
DROP POLICY IF EXISTS "Public can read active promo codes" ON public.promo_codes;
CREATE POLICY "Public can read active promo codes" 
ON public.promo_codes FOR SELECT 
USING (is_active = true);
