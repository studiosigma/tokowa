-- Migration: Add store_description column to stores table
-- Run this in Supabase SQL Editor if your table already exists

ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS store_description TEXT DEFAULT '';
