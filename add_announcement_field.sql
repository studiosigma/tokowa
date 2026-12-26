-- Add announcement_text column to stores table
ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS announcement_text TEXT DEFAULT '🚚 Gratis Ongkir se-Jawa dengan minimal belanja Rp200rb | ⚡ Flash Sale sedang berlangsung!';
