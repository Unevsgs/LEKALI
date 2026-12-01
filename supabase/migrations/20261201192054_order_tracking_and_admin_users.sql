/*
# Live order tracking + admin user management

After an order is placed, its buyer and seller(s) can share their live location with each other.
Only the people on that order (and Lekali staff) can see it. Sharing stops automatically being
allowed once the order is cancelled or confirmed received.

1. New tables
- `order_locations` (order_id, user_id, party buyer|seller, lat, lng, accuracy_m, updated_at) - one row per person per order.
2. Functions
- `share_order_location(order, lat, lng, accuracy)` - buyer/seller of the order only; validates coordinates.
- `stop_order_location(order)` - removes the caller's own location.
- `get_order_parties(order)` - store name/slug/phone of sellers and buyer contact for people on the order.
- `admin_list_users(search)` - staff: users with email, roles, blocked flag.
- `admin_set_user_blocked(user, blocked)` - admin/super_admin, audited.
- `revoke_role(user, role)` - super_admin, audited.
3. Security
- RLS on `order_locations`: SELECT for buyer, order sellers, staff. No direct writes.
- Table added to the realtime publication so the map updates live (RLS still applies).
*/

CREATE TABLE IF NOT EXISTS order_locations (
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  party text NOT NULL CHECK (party IN ('buyer','seller')),
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  accuracy_m integer CHECK (accuracy_m IS NULL OR accuracy_m >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (order_id, user_id)
);
ALTER TABLE order_locations ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON order_locations TO authenticated;
DROP POLICY IF EXISTS "Order parties read locations" ON order_locations;
CREATE POLICY "Order parties read locations" ON order_locations FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM orders o WHERE o.id = order_locations.order_id AND o.buyer_id = auth.uid())
  OR is_order_seller(order_id)
  OR is_staff()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'order_locations') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE order_locations;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION share_order_location(p_order_id uuid, p_lat double precision, p_lng double precision, p_accuracy integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_party text;
BEGIN
  IF p_lat IS NULL OR p_lng IS NULL OR p_lat NOT BETWEEN -90 AND 90 OR p_lng NOT BETWEEN -180 AND 180 THEN
    RAISE EXCEPTION 'Invalid location';
  END IF;
  SELECT CASE WHEN o.buyer_id = auth.uid() THEN 'buyer'
              WHEN EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.seller_id = auth.uid()) THEN 'seller' END
  INTO v_party
  FROM orders o
  WHERE o.id = p_order_id AND o.status <> 'cancelled' AND o.buyer_confirmed_at IS NULL;
  IF v_party IS NULL THEN RAISE EXCEPTION 'Not authorized'; END IF;
  INSERT INTO order_locations (order_id, user_id, party, lat, lng, accuracy_m, updated_at)
  VALUES (p_order_id, auth.uid(), v_party, p_lat, p_lng, LEAST(GREATEST(p_accuracy, 0), 100000), now())
  ON CONFLICT (order_id, user_id) DO UPDATE
    SET lat = EXCLUDED.lat, lng = EXCLUDED.lng, accuracy_m = EXCLUDED.accuracy_m, updated_at = now();
END;
$$;
REVOKE EXECUTE ON FUNCTION share_order_location(uuid, double precision, double precision, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION share_order_location(uuid, double precision, double precision, integer) TO authenticated;

CREATE OR REPLACE FUNCTION stop_order_location(p_order_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM order_locations WHERE order_id = p_order_id AND user_id = auth.uid();
$$;
REVOKE EXECUTE ON FUNCTION stop_order_location(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION stop_order_location(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION get_order_parties(p_order_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o orders%ROWTYPE;
BEGIN
  SELECT * INTO o FROM orders WHERE id = p_order_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT (o.buyer_id = auth.uid() OR EXISTS (SELECT 1 FROM order_items WHERE order_id = o.id AND seller_id = auth.uid()) OR is_staff()) THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_build_object(
    'buyer', jsonb_build_object(
      'id', o.buyer_id,
      'name', o.shipping_address->>'recipient_name',
      'phone', o.shipping_address->>'phone'),
    'sellers', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', sp.user_id, 'store_name', sp.store_name, 'store_slug', sp.store_slug,
        'phone', pr.phone, 'business_address', sp.business_address,
        'facebook_url', sp.facebook_url, 'facebook_verified', sp.facebook_verified))
      FROM seller_profiles sp LEFT JOIN profiles pr ON pr.id = sp.user_id
      WHERE sp.user_id IN (SELECT DISTINCT seller_id FROM order_items WHERE order_id = o.id AND seller_id IS NOT NULL)
    ), '[]'::jsonb)
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION get_order_parties(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_order_parties(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION admin_list_users(p_search text DEFAULT NULL)
RETURNS TABLE (id uuid, email text, full_name text, phone text, is_blocked boolean, created_at timestamptz, roles text[], store_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_staff() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  SELECT u.id, u.email::text, p.full_name, p.phone, COALESCE(p.is_blocked, false), u.created_at,
         COALESCE((SELECT array_agg(r.role ORDER BY r.role) FROM admin_roles r WHERE r.user_id = u.id), '{}'::text[]),
         sp.store_name
  FROM auth.users u
  LEFT JOIN profiles p ON p.id = u.id
  LEFT JOIN seller_profiles sp ON sp.user_id = u.id
  WHERE p_search IS NULL OR p_search = ''
     OR u.email ILIKE '%' || p_search || '%' OR p.full_name ILIKE '%' || p_search || '%' OR p.phone ILIKE '%' || p_search || '%'
  ORDER BY u.created_at DESC
  LIMIT 200;
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_list_users(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_list_users(text) TO authenticated;

CREATE OR REPLACE FUNCTION admin_set_user_blocked(p_user uuid, p_blocked boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (has_role('admin') OR has_role('super_admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_user = auth.uid() THEN RAISE EXCEPTION 'Cannot block yourself'; END IF;
  IF EXISTS (SELECT 1 FROM admin_roles WHERE user_id = p_user AND role = 'super_admin') AND NOT has_role('super_admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE profiles SET is_blocked = p_blocked WHERE id = p_user;
  IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;
  IF p_blocked THEN
    UPDATE products SET active = false WHERE seller_id = p_user;
  END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), CASE WHEN p_blocked THEN 'user.block' ELSE 'user.unblock' END, 'user', p_user::text, '{}'::jsonb);
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_set_user_blocked(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_user_blocked(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION revoke_role(p_user uuid, p_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT has_role('super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_user = auth.uid() AND p_role = 'super_admin' THEN RAISE EXCEPTION 'Cannot remove own super admin'; END IF;
  DELETE FROM admin_roles WHERE user_id = p_user AND role = p_role;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'role.revoke', 'user', p_user::text, jsonb_build_object('role', p_role));
END;
$$;
REVOKE EXECUTE ON FUNCTION revoke_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION revoke_role(uuid, text) TO authenticated;