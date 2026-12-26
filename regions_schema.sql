-- 1. Create Provinces Table
CREATE TABLE IF NOT EXISTS public.provinces (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

-- 2. Create Cities Table
CREATE TABLE IF NOT EXISTS public.cities (
    id SERIAL PRIMARY KEY,
    province_id INTEGER REFERENCES public.provinces(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) -- Kota atau Kabupaten
);

-- 3. Update Stores Table to include Origin
ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS origin_province_id INTEGER REFERENCES public.provinces(id),
ADD COLUMN IF NOT EXISTS origin_city_id INTEGER REFERENCES public.cities(id);

-- 4. Populate Provinces (All 38)
INSERT INTO public.provinces (id, name) VALUES
(1, 'Aceh'), (2, 'Sumatera Utara'), (3, 'Sumatera Barat'), (4, 'Riau'), (5, 'Kepulauan Riau'),
(6, 'Jambi'), (7, 'Sumatera Selatan'), (8, 'Bangka Belitung'), (9, 'Bengkulu'), (10, 'Lampung'),
(11, 'DKI Jakarta'), (12, 'Jawa Barat'), (13, 'Banten'), (14, 'Jawa Tengah'), (15, 'DI Yogyakarta'),
(16, 'Jawa Timur'), (17, 'Bali'), (18, 'Nusa Tenggara Barat'), (19, 'Nusa Tenggara Timur'),
(20, 'Kalimantan Barat'), (21, 'Kalimantan Tengah'), (22, 'Kalimantan Selatan'), (23, 'Kalimantan Timur'), (24, 'Kalimantan Utara'),
(25, 'Sulawesi Utara'), (26, 'Gorontalo'), (27, 'Sulawesi Tengah'), (28, 'Sulawesi Barat'), (29, 'Sulawesi Selatan'), (30, 'Sulawesi Tenggara'),
(31, 'Maluku'), (32, 'Maluku Utara'), (33, 'Papua'), (34, 'Papua Barat'), (35, 'Papua Tengah'), (36, 'Papua Pegunungan'), (37, 'Papua Selatan'), (38, 'Papua Barat Daya')
ON CONFLICT (id) DO NOTHING;

-- 5. Populate Cities (Sample Major Cities - You can add more via CSV Import)
-- Format: (id, province_id, name, type)
INSERT INTO public.cities (province_id, name, type) VALUES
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
(25, 'Manado', 'Kota');

-- 6. Create Global Shipping Rates Table
CREATE TABLE IF NOT EXISTS public.global_shipping_rates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    origin_city_id INTEGER REFERENCES public.cities(id),
    dest_city_id INTEGER REFERENCES public.cities(id),
    courier_name VARCHAR(50),
    service_name VARCHAR(50),
    cost_per_kg BIGINT DEFAULT 0,
    min_days INTEGER,
    max_days INTEGER,
    UNIQUE(origin_city_id, dest_city_id, courier_name, service_name)
);

-- 7. Populate Starter Rates (Sample Routes)
-- origin_city_id: 1(JKT), 6(BDG), 22(SBY)
INSERT INTO public.global_shipping_rates 
(origin_city_id, dest_city_id, courier_name, service_name, cost_per_kg, min_days, max_days)
VALUES 
-- Dari Jakarta
(1, 6, 'JNE', 'REG', 11000, 2, 3), (1, 6, 'JNE', 'YES', 22000, 1, 1),
(1, 22, 'JNE', 'REG', 19000, 2, 4), (1, 22, 'TIKI', 'REG', 18000, 2, 3),
(1, 29, 'JNE', 'REG', 35000, 3, 5), (1, 34, 'JNE', 'REG', 45000, 4, 6),
-- Dari Bandung
(6, 1, 'JNE', 'REG', 11000, 1, 2), (6, 22, 'JNE', 'REG', 20000, 2, 4),
-- Dari Surabaya
(22, 1, 'JNE', 'REG', 19000, 2, 4), (22, 6, 'JNE', 'REG', 20000, 2, 4)
ON CONFLICT DO NOTHING;
