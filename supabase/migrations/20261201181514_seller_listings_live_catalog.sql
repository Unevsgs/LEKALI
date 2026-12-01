/*
# Seller listings and live catalogue

1. Summary
   The storefront now reads listings from the database. Verified sellers can create
   and edit listings through a checked function, upload photos, and see orders that
   contain their items. Staff moderation is separated from seller pause/resume.

2. Modified tables
   - `products`
     - `seller_id` (uuid, nullable; null for Lekali-curated seed listings)
     - `original_price` (int, nullable, must exceed price)
     - `location` (text), `description` (text, <= 2000)
     - `attributes` (jsonb object, template-specific details such as origin, variants, km)
     - `rating` (numeric 0-5), `reviews` (int), `seller_verified` (bool)
     - `deal_sold_percent` (int 0-100, nullable; listing shows in Flash Deals when set)
     - `featured_rank` (int, nullable; order of the Trending rail)
     - `blocked` (bool; set only by staff, hides listing regardless of seller)
     - `id` now defaults to a random `l_xxxxxxxxxx` id for new listings
   - `order_items.seller_id` (uuid, nullable) snapshot of the listing's seller

3. Security
   - Public SELECT on products now requires `active AND NOT blocked`.
   - Sellers can SELECT their own listings (including paused / blocked).
   - Sellers can SELECT order_items where they are the seller, and orders containing
     their items (via SECURITY DEFINER helper `is_order_seller` to avoid policy recursion).
   - No direct INSERT/UPDATE grants on products. Writes go through:
     - `seller_save_listing(...)`: caller must have an approved, verified seller store;
       validates template, price, stock, text lengths and attributes size; seller name and
       verified flag come from the store, never the client.
     - `seller_set_listing_active(id, active)`: own listings only.
     - `seller_set_order_status(order, status)`: only for orders where every item is the
       caller's; confirmed -> packed -> shipped. Audited.
   - `admin_set_product_active` now toggles `blocked` (so sellers cannot undo moderation).
   - `place_order` now records seller_id and ignores blocked listings.
   - New public storage bucket `listing-images` (5 MB, jpeg/png/webp); upload/delete only in
     the caller's own `<uid>/` folder.

4. Notes
   1. Seed listings p1-p17 receive the details previously bundled in the app.
   2. All functions revoke EXECUTE from PUBLIC/anon.
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS attributes jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS rating numeric(2,1) NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS reviews integer NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_verified boolean NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS deal_sold_percent integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS featured_rank integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS blocked boolean NOT NULL DEFAULT false;
ALTER TABLE products ALTER COLUMN id SET DEFAULT ('l_' || substr(md5(gen_random_uuid()::text), 1, 10));

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_original_price_check') THEN
    ALTER TABLE products ADD CONSTRAINT products_original_price_check CHECK (original_price IS NULL OR original_price > price);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_attributes_object') THEN
    ALTER TABLE products ADD CONSTRAINT products_attributes_object CHECK (jsonb_typeof(attributes) = 'object');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_rating_range') THEN
    ALTER TABLE products ADD CONSTRAINT products_rating_range CHECK (rating BETWEEN 0 AND 5);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_deal_range') THEN
    ALTER TABLE products ADD CONSTRAINT products_deal_range CHECK (deal_sold_percent IS NULL OR deal_sold_percent BETWEEN 0 AND 100);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS products_seller_idx ON products(seller_id);
CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_slug);

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS seller_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS order_items_seller_idx ON order_items(seller_id);

-- Seed details for curated listings
UPDATE products p SET
  original_price = v.op, location = v.loc, rating = v.rating, reviews = v.reviews,
  seller_verified = v.ver, attributes = v.attrs, deal_sold_percent = v.deal, featured_rank = v.rank
FROM (VALUES
  ('p1', 1100, 'Ilam', 4.9, 412, true, '{"origin":"Kanyam, 1,800 m","grade":"FTGFOP1","harvest":"Spring 2026","unit":"100 g","notes":["Floral","Muscatel","Honeyed"]}'::jsonb, NULL::int, 8),
  ('p2', NULL, 'Lamjung', 4.8, 198, true, '{"origin":"Lamjung cliffs","grade":"Raw, unfiltered","harvest":"Autumn 2026","unit":"500 g","notes":["Earthy","Smoky","Bold"]}'::jsonb, NULL, NULL),
  ('p3', 11500, 'Kathmandu', 4.9, 87, true, '{"origin":"Chyangra wool","grade":"100% cashmere","harvest":"Hand loomed","unit":"piece","notes":["Featherlight","Warm","Heirloom"]}'::jsonb, 34, NULL),
  ('p4', NULL, 'Gulmi', 4.7, 156, true, '{"origin":"Gulmi, 1,400 m","grade":"Specialty AA","harvest":"Winter 2026","unit":"250 g","notes":["Cocoa","Citrus","Caramel"]}'::jsonb, NULL, NULL),
  ('p5', NULL, 'Palpa', 4.6, 64, false, '{"origin":"Tansen weavers","grade":"Hand-loomed","harvest":"Made to order","unit":"piece","notes":["Traditional","Geometric","Festive"]}'::jsonb, NULL, NULL),
  ('p6', 7000, 'Lalitpur', 4.8, 121, true, '{"origin":"Patan artisans","grade":"7-metal alloy","harvest":"Hand forged","unit":"piece","notes":["Deep tone","Long sustain"]}'::jsonb, NULL, NULL),
  ('p7', 49999, 'Kathmandu', 4.6, 932, true, '{"warranty":"1 yr official","variants":["8/128 GB","8/256 GB"]}'::jsonb, 72, 1),
  ('p8', 112000, 'Kathmandu', 4.7, 301, true, '{"warranty":"2 yr official","variants":["16/512 GB","16/1 TB"]}'::jsonb, NULL, 6),
  ('p9', 15999, 'Pokhara', 4.5, 548, true, '{"warranty":"1 yr","variants":["Black","Sand"]}'::jsonb, 48, 4),
  ('p10', 7200, 'Kathmandu', 4.4, 220, false, '{"warranty":"30-day return","variants":["UK 7","UK 8","UK 9"]}'::jsonb, 91, 7),
  ('p11', 2400, 'Lalitpur', 4.7, 376, true, '{"warranty":"Sealed","variants":["30 ml","50 ml"]}'::jsonb, 57, 5),
  ('p12', NULL, 'Bhaktapur', 4.9, 1204, true, '{"weight":"1 kg + 1 L","bestBeforeDays":3,"sameDay":true}'::jsonb, NULL, 2),
  ('p13', 6999, 'Online', 4.8, 689, true, '{"delivery":"Key by email in 2 min","validity":"12 months"}'::jsonb, 86, 3),
  ('p14', NULL, 'Pokhara, Lakeside', 4.5, 12, false, '{"condition":8,"negotiable":true}'::jsonb, NULL, NULL),
  ('p15', NULL, 'Lalitpur, Jawalakhel', 4.6, 41, true, '{"year":2021,"km":18400,"fuel":"Petrol"}'::jsonb, NULL, NULL),
  ('p16', NULL, 'Kathmandu Valley', 4.8, 512, true, '{"rateUnit":"visit","nextSlot":"Today, 3:00 PM","area":"Valley-wide"}'::jsonb, NULL, NULL),
  ('p17', NULL, 'Lalitpur, Sanepa', 4.7, 23, true, '{"area":"1,150 sq ft","beds":2,"listing":"Rent"}'::jsonb, NULL, NULL)
) AS v(id, op, loc, rating, reviews, ver, attrs, deal, rank)
WHERE p.id = v.id AND p.seller_id IS NULL;

-- Read access
GRANT SELECT ON products TO anon, authenticated;

DROP POLICY IF EXISTS "Public read active products" ON products;
DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'products' AND cmd = 'SELECT'
    AND policyname NOT IN ('Staff read all products') LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON products', r.policyname);
  END LOOP;
END $$;

CREATE POLICY "Public read live products" ON products FOR SELECT
TO anon, authenticated USING (active AND NOT blocked);

DROP POLICY IF EXISTS "Sellers read own products" ON products;
CREATE POLICY "Sellers read own products" ON products FOR SELECT
TO authenticated USING (seller_id = auth.uid());

CREATE OR REPLACE FUNCTION is_order_seller(p_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM order_items WHERE order_id = p_order_id AND seller_id = auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION is_order_seller(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_order_seller(uuid) TO authenticated;

DROP POLICY IF EXISTS "Sellers read orders with their items" ON orders;
CREATE POLICY "Sellers read orders with their items" ON orders FOR SELECT
TO authenticated USING (is_order_seller(id));

DROP POLICY IF EXISTS "Sellers read own order items" ON order_items;
CREATE POLICY "Sellers read own order items" ON order_items FOR SELECT
TO authenticated USING (seller_id = auth.uid());

-- Seller listing write
CREATE OR REPLACE FUNCTION seller_save_listing(
  p_id text, p_category_slug text, p_template text, p_title text, p_price integer,
  p_original_price integer, p_stock integer, p_location text, p_description text,
  p_image text, p_attributes jsonb
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_store seller_profiles%ROWTYPE;
  v_id text;
BEGIN
  SELECT * INTO v_store FROM seller_profiles WHERE user_id = v_uid;
  IF v_store.user_id IS NULL OR NOT v_store.verified OR v_store.kyc_status <> 'approved' THEN
    RAISE EXCEPTION 'Seller not verified';
  END IF;
  IF p_template NOT IN ('physical','perishable','origin','digital','classified','service','vehicle','property') THEN
    RAISE EXCEPTION 'Invalid template';
  END IF;
  IF p_category_slug !~ '^[a-z0-9-]{2,40}$' THEN RAISE EXCEPTION 'Invalid category'; END IF;
  IF p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 4 AND 120 THEN RAISE EXCEPTION 'Invalid title'; END IF;
  IF p_price IS NULL OR p_price < 1 OR p_price > 100000000 THEN RAISE EXCEPTION 'Invalid price'; END IF;
  IF p_original_price IS NOT NULL AND p_original_price <= p_price THEN RAISE EXCEPTION 'Invalid original price'; END IF;
  IF p_stock IS NOT NULL AND (p_stock < 0 OR p_stock > 100000) THEN RAISE EXCEPTION 'Invalid stock'; END IF;
  IF length(coalesce(p_location, '')) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Invalid location'; END IF;
  IF length(coalesce(p_description, '')) > 2000 THEN RAISE EXCEPTION 'Invalid description'; END IF;
  IF p_image IS NULL OR length(p_image) > 500 OR p_image !~ '^https://' THEN RAISE EXCEPTION 'Invalid image'; END IF;
  IF p_attributes IS NULL OR jsonb_typeof(p_attributes) <> 'object' OR length(p_attributes::text) > 4000 THEN
    RAISE EXCEPTION 'Invalid details';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO products (title, template, category_slug, price, original_price, image, seller_name, seller_id,
      seller_verified, stock, location, description, attributes, active)
    VALUES (btrim(p_title), p_template, p_category_slug, p_price, p_original_price, p_image, v_store.store_name, v_uid,
      true, p_stock, btrim(p_location), nullif(btrim(p_description), ''), p_attributes, true)
    RETURNING id INTO v_id;
  ELSE
    UPDATE products SET title = btrim(p_title), template = p_template, category_slug = p_category_slug,
      price = p_price, original_price = p_original_price, image = p_image, seller_name = v_store.store_name,
      stock = p_stock, location = btrim(p_location), description = nullif(btrim(p_description), ''),
      attributes = p_attributes
    WHERE id = p_id AND seller_id = v_uid
    RETURNING id INTO v_id;
    IF v_id IS NULL THEN RAISE EXCEPTION 'Listing not found'; END IF;
  END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION seller_save_listing(text, text, text, text, integer, integer, integer, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seller_save_listing(text, text, text, text, integer, integer, integer, text, text, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION seller_set_listing_active(p_id text, p_active boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE products SET active = p_active WHERE id = p_id AND seller_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION seller_set_listing_active(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seller_set_listing_active(text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION seller_set_order_status(p_order_id uuid, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_current text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = p_order_id AND seller_id = auth.uid())
     OR EXISTS (SELECT 1 FROM order_items WHERE order_id = p_order_id AND seller_id IS DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT status INTO v_current FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT ((v_current = 'placed' AND p_status = 'confirmed')
       OR (v_current = 'confirmed' AND p_status = 'packed')
       OR (v_current = 'packed' AND p_status = 'shipped')) THEN
    RAISE EXCEPTION 'Invalid status change';
  END IF;
  UPDATE orders SET status = p_status WHERE id = p_order_id;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'order.status.seller', 'orders', p_order_id::text, jsonb_build_object('from', v_current, 'to', p_status));
END;
$$;
REVOKE EXECUTE ON FUNCTION seller_set_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seller_set_order_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION admin_set_product_active(p_product_id text, p_active boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (has_role('moderator') OR has_role('admin') OR has_role('super_admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE products SET blocked = NOT p_active WHERE id = p_product_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), CASE WHEN p_active THEN 'listing.restore' ELSE 'listing.hide' END, 'products', p_product_id, '{}'::jsonb);
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_set_product_active(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_product_active(text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION place_order(p_address_id uuid, p_payment_method text, p_items jsonb)
RETURNS TABLE(order_id uuid, order_number text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_addr jsonb;
  v_item jsonb;
  v_qty integer;
  v_prod products%ROWTYPE;
  v_subtotal integer := 0;
  v_fee integer;
  v_order uuid;
  v_number text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE id = v_uid AND is_blocked) THEN RAISE EXCEPTION 'Account blocked'; END IF;
  IF p_payment_method IS DISTINCT FROM 'cod' THEN RAISE EXCEPTION 'Payment method unavailable'; END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Invalid items';
  END IF;

  SELECT jsonb_build_object(
    'recipient_name', a.recipient_name, 'phone', a.phone, 'street', a.street, 'landmark', a.landmark,
    'municipality', a.municipality_name, 'ward', a.ward, 'district', d.name, 'province', pr.name
  ) INTO v_addr
  FROM addresses a JOIN districts d ON d.id = a.district_id JOIN provinces pr ON pr.id = a.province_id
  WHERE a.id = p_address_id AND a.user_id = v_uid;
  IF v_addr IS NULL THEN RAISE EXCEPTION 'Invalid address'; END IF;

  v_number := 'LK-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  INSERT INTO orders (order_number, buyer_id, shipping_address, payment_method, status, subtotal, delivery_fee, total)
  VALUES (v_number, v_uid, v_addr, p_payment_method, 'placed', 0, 0, 0) RETURNING id INTO v_order;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty < 1 OR v_qty > 20 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
    SELECT * INTO v_prod FROM products WHERE id = v_item->>'product_id' AND active AND NOT blocked FOR UPDATE;
    IF NOT FOUND OR v_prod.template NOT IN ('physical','perishable','origin','digital') THEN RAISE EXCEPTION 'Item unavailable'; END IF;
    IF v_prod.seller_id = v_uid THEN RAISE EXCEPTION 'Item unavailable'; END IF;
    IF v_prod.stock IS NOT NULL THEN
      IF v_prod.stock < v_qty THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
      UPDATE products SET stock = stock - v_qty WHERE id = v_prod.id;
    END IF;
    INSERT INTO order_items (order_id, product_id, title, image, seller_name, seller_id, unit_price, quantity, line_total)
    VALUES (v_order, v_prod.id, v_prod.title, v_prod.image, v_prod.seller_name, v_prod.seller_id, v_prod.price, v_qty, v_prod.price * v_qty);
    v_subtotal := v_subtotal + v_prod.price * v_qty;
  END LOOP;

  v_fee := CASE WHEN v_subtotal >= 2000 THEN 0 ELSE 100 END;
  UPDATE orders SET subtotal = v_subtotal, delivery_fee = v_fee, total = v_subtotal + v_fee WHERE id = v_order;

  order_id := v_order;
  order_number := v_number;
  RETURN NEXT;
END;
$$;
REVOKE EXECUTE ON FUNCTION place_order(uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION place_order(uuid, text, jsonb) TO authenticated;

-- Listing photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('listing-images', 'listing-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 5242880, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS "Sellers upload listing images" ON storage.objects;
CREATE POLICY "Sellers upload listing images" ON storage.objects FOR INSERT
TO authenticated WITH CHECK (bucket_id = 'listing-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Sellers delete listing images" ON storage.objects;
CREATE POLICY "Sellers delete listing images" ON storage.objects FOR DELETE
TO authenticated USING (bucket_id = 'listing-images' AND (storage.foldername(name))[1] = auth.uid()::text);
