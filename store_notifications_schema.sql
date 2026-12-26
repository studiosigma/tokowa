-- Create store_notifications table
CREATE TABLE IF NOT EXISTS public.store_notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.store_notifications ENABLE ROW LEVEL SECURITY;

-- 1. Store owners can view and update their own notifications
CREATE POLICY "Store owners can manage their notifications" 
ON public.store_notifications 
FOR ALL 
USING (
  store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
);

-- 2. Admins can view, insert, and delete notifications for any store
CREATE POLICY "Admins can manage all notifications" 
ON public.store_notifications 
FOR ALL 
USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
);

-- Note: Run this script in the Supabase SQL Editor.
