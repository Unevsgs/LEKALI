/*
# Commerce core: products, orders, enquiries, KYC storage, staff review

Makes the marketplace buttons real: buyers can place orders, send offers/enquiries,
sellers can submit KYC, and staff can approve sellers.

1. New Tables
- `products` - catalogue rows (id text, title, template, category_slug, price, image, seller_name, stock, active).
  Seeded with the 17 launch listings so the server owns prices.
- `orders` - one per checkout (order_number, buyer_id, address snapshot, payment_method, status, escrow_status, subtotal, delivery_fee, total).
- `order_items` - line snapshots (order_id, product_id, title, image, unit_price, quantity, line_total).
- `inquiries` - offers, contact requests and booking requests from buyers (product_id, kind, offer_amount, message, preferred_date, status).

2. Functions
- `place_order(address_id, payment_method, items)` - validates address ownership, quantities (1-20), lines (1-50),
  looks up prices server-side, recomputes totals, decrements stock. Cash on delivery only until gateways are connected.
- `cancel_order(order_id)` - buyer may cancel own order while still `placed`.
- `submit_seller_kyc()` - seller moves own kyc_status to `submitted` (needs at least one document).
- `review_seller(user, decision, note)` - moderators/admins approve or reject; approval grants the `seller` role. Audited.

3. Storage
- Private bucket `kyc-documents` (5 MB, jpeg/png/webp/pdf). Owners write/read inside their own uid folder; staff read.

4. Security
- RLS on all new tables. Products: public read of active rows. Orders/items/inquiries: owner or staff read.
- No direct INSERT/UPDATE on orders/items: only through `place_order` / `cancel_order`.
- Inquiries: column-restricted INSERT, buyer_id defaults to auth.uid().
- All SECURITY DEFINER functions set search_path and are not executable by anon.
*/

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  title text NOT NULL,
  template text NOT NULL CHECK (template IN ('physical','perishable','origin','digital','classified','service','vehicle','property')),
  category_slug text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  image text NOT NULL,
  seller_name text NOT NULL,
  stock integer CHECK (stock IS NULL OR stock >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON products FROM anon, authenticated;
GRANT SELECT ON products TO anon, authenticated;
DROP POLICY IF EXISTS "Anyone reads active products" ON products;
CREATE POLICY "Anyone reads active products" ON products FOR SELECT TO anon, authenticated USING (active OR is_staff());

INSERT INTO products (id, title, template, category_slug, price, image, seller_name, stock) VALUES
('p1','Kanyam First Flush Green Tea','origin','ilam-tea',850,'/p-tea.webp','Kanyam Tea Estate',NULL),
('p2','Wild Himalayan Cliff Honey','origin','ilam-tea',2400,'/p-honey.webp','Gurung Hive Co.',NULL),
('p3','Handwoven Pure Pashmina Shawl','origin','ilam-tea',8900,'/p-pashmina.webp','Bouddha Loom House',NULL),
('p4','Gulmi Organic Arabica Beans','origin','ilam-tea',1350,'/p-coffee.webp','Gulmi Coffee Collective',NULL),
('p5','Palpali Dhaka Topi','origin','ilam-tea',950,'/p-dhaka.webp','Palpa Dhaka Ghar',NULL),
('p6','Patan Hand-Hammered Singing Bowl','origin','ilam-tea',6200,'/p-singingbowl.webp','Lalitpur Metalcraft',NULL),
('p7','Nova X5 5G Smartphone','physical','electronics',42999,'/p-phone.webp','DigiHub Nepal',14),
('p8','AirBook 14 Laptop, Ryzen 7','physical','computers',98500,'/p-laptop.webp','New Road Computers',6),
('p9','Studio ANC Wireless Headphones','physical','electronics',11499,'/p-headphones.webp','SoundStation',32),
('p10','Volt Runner Trail Sneakers','physical','fashion',5499,'/p-sneakers.webp','Thamel Kicks',3),
('p11','Himalayan Rhododendron Glow Serum','physical','beauty',1890,'/p-skincare.webp','Lali Botanicals',58),
('p12','Bhaktapur Juju Dhau & Fresh Milk Pack','perishable','dairy-fresh',420,'/p-milk.webp','Bhaktapur Dairy Co-op',NULL),
('p13','Office Pro Suite, 1-Year Licence','digital','software',3499,'/p-software.webp','KeyVault Nepal',NULL),
('p14','Vintage 35mm Film Camera','classified','second-hand',18500,'/p-camera.webp','Aashish S.',NULL),
('p15','150cc Commuter Bike, Single Owner','vehicle','vehicles',265000,'/p-bike.webp','Ride Nepal Motors',NULL),
('p16','Home Plumbing & Leak Repair','service','services',800,'/p-service.webp','FixIt Kathmandu',NULL),
('p17','2BHK Apartment with Mountain View','property','real-estate',45000,'/p-apartment.webp','Basera Realty',NULL)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  buyer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  shipping_address jsonb NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('cod','esewa','khalti','fonepay','connectips')),
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed','awaiting_payment','confirmed','packed','shipped','delivered','cancelled')),
  escrow_status text NOT NULL DEFAULT 'not_funded' CHECK (escrow_status IN ('not_funded','held','released','refunded')),
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  delivery_fee integer NOT NULL CHECK (delivery_fee >= 0),
  total integer NOT NULL CHECK (total >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_buyer_idx ON orders (buyer_id, created_at DESC);
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON orders FROM anon, authenticated;
GRANT SELECT ON orders TO authenticated;
DROP POLICY IF EXISTS "Buyers read own orders" ON orders;
CREATE POLICY "Buyers read own orders" ON orders FOR SELECT TO authenticated USING (buyer_id = auth.uid() OR is_staff());

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES products(id),
  title text NOT NULL,
  image text NOT NULL,
  seller_name text NOT NULL,
  unit_price integer NOT NULL CHECK (unit_price > 0),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  line_total integer NOT NULL CHECK (line_total > 0)
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_items FROM anon, authenticated;
GRANT SELECT ON order_items TO authenticated;
DROP POLICY IF EXISTS "Buyers read own order items" ON order_items;
CREATE POLICY "Buyers read own order items" ON order_items FOR SELECT TO authenticated
USING (is_staff() OR EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.buyer_id = auth.uid()));

CREATE TABLE IF NOT EXISTS inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES products(id),
  kind text NOT NULL CHECK (kind IN ('offer','contact','booking')),
  offer_amount integer CHECK (offer_amount IS NULL OR offer_amount BETWEEN 1 AND 100000000),
  message text NOT NULL CHECK (char_length(message) BETWEEN 2 AND 500),
  preferred_date date,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','seen','accepted','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'offer' OR offer_amount IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS inquiries_buyer_idx ON inquiries (buyer_id, created_at DESC);
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON inquiries FROM anon, authenticated;
GRANT SELECT ON inquiries TO authenticated;
GRANT INSERT (product_id, kind, offer_amount, message, preferred_date) ON inquiries TO authenticated;
DROP POLICY IF EXISTS "Buyers read own inquiries" ON inquiries;
CREATE POLICY "Buyers read own inquiries" ON inquiries FOR SELECT TO authenticated USING (buyer_id = auth.uid() OR is_staff());
DROP POLICY IF EXISTS "Buyers send inquiries" ON inquiries;
CREATE POLICY "Buyers send inquiries" ON inquiries FOR INSERT TO authenticated
WITH CHECK (buyer_id = auth.uid() AND EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.active));

CREATE OR REPLACE FUNCTION place_order(p_address_id uuid, p_payment_method text, p_items jsonb)
RETURNS TABLE (order_id uuid, order_number text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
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
    SELECT * INTO v_prod FROM products WHERE id = v_item->>'product_id' AND active FOR UPDATE;
    IF NOT FOUND OR v_prod.template NOT IN ('physical','perishable','origin','digital') THEN RAISE EXCEPTION 'Item unavailable'; END IF;
    IF v_prod.stock IS NOT NULL THEN
      IF v_prod.stock < v_qty THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
      UPDATE products SET stock = stock - v_qty WHERE id = v_prod.id;
    END IF;
    INSERT INTO order_items (order_id, product_id, title, image, seller_name, unit_price, quantity, line_total)
    VALUES (v_order, v_prod.id, v_prod.title, v_prod.image, v_prod.seller_name, v_prod.price, v_qty, v_prod.price * v_qty);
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

CREATE OR REPLACE FUNCTION cancel_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  UPDATE orders SET status = 'cancelled', updated_at = now()
  WHERE id = p_order_id AND buyer_id = auth.uid() AND status = 'placed'
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN RAISE EXCEPTION 'Order cannot be cancelled'; END IF;
  UPDATE products p SET stock = p.stock + oi.quantity
  FROM order_items oi WHERE oi.order_id = v_id AND oi.product_id = p.id AND p.stock IS NOT NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION cancel_order(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION cancel_order(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION submit_seller_kyc()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM kyc_documents WHERE user_id = v_uid AND status = 'pending') THEN
    RAISE EXCEPTION 'Upload a document first';
  END IF;
  UPDATE seller_profiles SET kyc_status = 'submitted', updated_at = now()
  WHERE user_id = v_uid AND kyc_status IN ('not_submitted','rejected');
  IF NOT FOUND THEN RAISE EXCEPTION 'Nothing to submit'; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION submit_seller_kyc() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION submit_seller_kyc() TO authenticated;

CREATE OR REPLACE FUNCTION review_seller(p_user uuid, p_decision text, p_note text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF NOT (has_role('moderator') OR has_role('admin') OR has_role('super_admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF p_decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
  IF p_note IS NOT NULL AND char_length(p_note) > 300 THEN RAISE EXCEPTION 'Note too long'; END IF;

  UPDATE seller_profiles SET kyc_status = p_decision, verified = (p_decision = 'approved'), updated_at = now()
  WHERE user_id = p_user AND kyc_status = 'submitted';
  IF NOT FOUND THEN RAISE EXCEPTION 'Seller not awaiting review'; END IF;

  UPDATE kyc_documents SET status = p_decision, reviewer_note = p_note, reviewed_by = v_actor, reviewed_at = now()
  WHERE user_id = p_user AND status = 'pending';

  IF p_decision = 'approved' THEN
    INSERT INTO admin_roles (user_id, role, granted_by) VALUES (p_user, 'seller', v_actor) ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (v_actor, 'seller.' || p_decision, 'seller_profiles', p_user::text, jsonb_build_object('note', p_note));
END;
$$;
REVOKE EXECUTE ON FUNCTION review_seller(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION review_seller(uuid, text, text) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('kyc-documents', 'kyc-documents', false, 5242880, ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "KYC owners upload to own folder" ON storage.objects;
CREATE POLICY "KYC owners upload to own folder" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'kyc-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "KYC owners and staff read" ON storage.objects;
CREATE POLICY "KYC owners and staff read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'kyc-documents' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_staff()));
DROP POLICY IF EXISTS "KYC owners delete own files" ON storage.objects;
CREATE POLICY "KYC owners delete own files" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'kyc-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
