/*
# Admin order status and listing moderation

1. Summary
   Lets Lekali staff move orders through fulfilment and hide or restore listings,
   through checked functions rather than direct table writes.

2. Security changes
   - New SELECT policy on `products` so staff can see hidden (inactive) listings too.
   - `admin_set_order_status(p_order_id, p_status)`: SECURITY DEFINER, caller must be
     moderator / finance / admin / super_admin. Allowed forward path:
     placed -> confirmed -> packed -> shipped -> delivered. Cancel allowed before shipping;
     cancelling restores stock. Delivered COD orders mark escrow as released.
     Every change is written to audit_logs.
   - `admin_set_product_active(p_product_id, p_active)`: same staff check, writes audit log.
   - EXECUTE revoked from PUBLIC and anon, granted to authenticated.
*/

DROP POLICY IF EXISTS "Staff read all products" ON products;
CREATE POLICY "Staff read all products" ON products FOR SELECT
TO authenticated USING (is_staff());

CREATE OR REPLACE FUNCTION admin_set_order_status(p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_current text;
  v_method text;
  v_ok boolean;
BEGIN
  IF NOT (has_role('moderator') OR has_role('finance') OR has_role('admin') OR has_role('super_admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT status, payment_method INTO v_current, v_method FROM orders WHERE id = p_order_id FOR UPDATE;
  IF v_current IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  v_ok := (v_current IN ('placed','awaiting_payment') AND p_status = 'confirmed')
       OR (v_current = 'confirmed' AND p_status = 'packed')
       OR (v_current = 'packed' AND p_status = 'shipped')
       OR (v_current = 'shipped' AND p_status = 'delivered')
       OR (v_current IN ('placed','awaiting_payment','confirmed','packed') AND p_status = 'cancelled');
  IF NOT v_ok THEN
    RAISE EXCEPTION 'Invalid status change';
  END IF;

  IF p_status = 'cancelled' THEN
    UPDATE products p SET stock = p.stock + oi.quantity
    FROM order_items oi
    WHERE oi.order_id = p_order_id AND oi.product_id = p.id AND p.stock IS NOT NULL;
  END IF;

  UPDATE orders
  SET status = p_status,
      escrow_status = CASE
        WHEN p_status = 'delivered' AND v_method = 'cod' THEN 'released'
        ELSE escrow_status END
  WHERE id = p_order_id;

  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'order.status', 'orders', p_order_id::text,
          jsonb_build_object('from', v_current, 'to', p_status));
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_set_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_order_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION admin_set_product_active(p_product_id text, p_active boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (has_role('moderator') OR has_role('admin') OR has_role('super_admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE products SET active = p_active WHERE id = p_product_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found';
  END IF;

  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), CASE WHEN p_active THEN 'listing.restore' ELSE 'listing.hide' END,
          'products', p_product_id, '{}'::jsonb);
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_set_product_active(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_product_active(text, boolean) TO authenticated;
