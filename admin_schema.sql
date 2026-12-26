-- Admin Panel SQL Setup for TokoWA
-- Run this in Supabase SQL Editor

-- 1. Create admin_users table
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. RLS for admin_users table
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only admins can read admin_users" ON public.admin_users FOR SELECT USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- 3. Allow admins to read ALL stores (bypass tenant isolation)
CREATE POLICY "Admins can view all stores" ON public.stores FOR SELECT USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- 4. Allow admins to update ANY store (e.g. toggle is_active)
CREATE POLICY "Admins can update all stores" ON public.stores FOR UPDATE USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- 5. Allow admins to delete ANY store
CREATE POLICY "Admins can delete all stores" ON public.stores FOR DELETE USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- 6. Allow admins to read ALL products
CREATE POLICY "Admins can view all products" ON public.products FOR SELECT USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- 7. Announcements table for broadcast
CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read active announcements" ON public.announcements FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage announcements" ON public.announcements FOR ALL USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- ============================================================
-- IMPORTANT: After running this, manually insert your own 
-- user_id into admin_users to grant yourself admin access:
--
--   INSERT INTO public.admin_users (user_id) 
--   VALUES ('YOUR-SUPABASE-USER-UUID-HERE');
--
-- You can find your user UUID in Supabase → Authentication → Users
-- ============================================================
