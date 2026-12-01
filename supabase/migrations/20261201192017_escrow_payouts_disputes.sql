/*
# Lekali Protect escrow: commission, payouts, disputes

Lekali holds the buyer's money after delivery. When the buyer confirms receipt (or staff decide),
finance releases each seller's share minus Lekali's commission. Buyers can raise a dispute before
release, which freezes the payout until staff resolve it.

1. New tables
- `commission_rules` (template pk, rate_bps 0-5000, updated_at) - commission per listing type; public read.
- `seller_payouts` (id, order_id, seller_id, gross, commission, net, rate_bps, status held|released|refunded,
  reference, created_at, released_at, released_by) - one row per seller per order.
- `disputes` (id, order_id, buyer_id, reason, details, status open|refunded|released, resolution_note,
  created_at, resolved_at, resolved_by).
2. Modified tables
- `orders`: `delivered_at`, `buyer_confirmed_at`.
3. Functions
- `create_order_payouts(order)` internal: builds held payouts when an order is delivered.
- `admin_set_order_status` updated: delivered -> escrow `held` (not released) and creates payouts.
- `confirm_order_received(order)` buyer: marks delivered + confirmed.
- `open_dispute(order, reason, details)` buyer.
- `admin_release_payout(payout, reference)` finance/admin.
- `admin_resolve_dispute(dispute, decision, note)` moderator/finance/admin.
- `admin_set_commission(template, rate_bps)` admin.
4. Security
- RLS on all new tables, no client writes (functions only).
- Payouts visible to the seller and staff; disputes to the buyer, the order's sellers and staff.
*/

CREATE TABLE IF NOT EXISTS commission_rules (
  template text PRIMARY KEY CHECK (template IN ('physical','perishable','origin','digital','classified','service','vehicle','property')),
  rate_bps integer NOT NULL CHECK (rate_bps BETWEEN 0 AND 5000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO commission_rules (template, rate_bps) VALUES
  ('physical', 800), ('perishable', 800), ('origin', 500), ('digital', 1000),
  ('classified', 0), ('service', 0), ('vehicle', 0), ('property', 0)
ON CONFLICT (template) DO NOTHING;
ALTER TABLE commission_rules ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON commission_rules TO anon, authenticated;
DROP POLICY IF EXISTS "Public read commission rules" ON commission_rules;
CREATE POLICY "Public read commission rules" ON commission_rules FOR SELECT TO anon, authenticated USING (true);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='delivered_at') THEN
    ALTER TABLE orders ADD COLUMN delivered_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='buyer_confirmed_at') THEN
    ALTER TABLE orders ADD COLUMN buyer_confirmed_at timestamptz;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS seller_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES auth.users(id),
  gross integer NOT NULL CHECK (gross >= 0),
  commission integer NOT NULL CHECK (commission >= 0),
  net integer NOT NULL CHECK (net >= 0),
  rate_bps integer NOT NULL,
  status text NOT NULL DEFAULT 'held' CHECK (status IN ('held','released','refunded')),
  reference text CHECK (reference IS NULL OR char_length(reference) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  released_at timestamptz,
  released_by uuid REFERENCES auth.users(id),
  UNIQUE (order_id, seller_id)
);
CREATE INDEX IF NOT EXISTS seller_payouts_seller_idx ON seller_payouts(seller_id);
CREATE INDEX IF NOT EXISTS seller_payouts_status_idx ON seller_payouts(status);
ALTER TABLE seller_payouts ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON seller_payouts TO authenticated;
DROP POLICY IF EXISTS "Sellers read own payouts" ON seller_payouts;
CREATE POLICY "Sellers read own payouts" ON seller_payouts FOR SELECT TO authenticated
USING (seller_id = auth.uid() OR is_staff());

CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES auth.users(id),
  reason text NOT NULL CHECK (reason IN ('not_received','damaged','not_as_described','wrong_item','other')),
  details text NOT NULL CHECK (char_length(details) BETWEEN 10 AND 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','refunded','released')),
  resolution_note text CHECK (resolution_note IS NULL OR char_length(resolution_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS disputes_order_idx ON disputes(order_id);
CREATE UNIQUE INDEX IF NOT EXISTS disputes_one_open_per_order ON disputes(order_id) WHERE status = 'open';
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON disputes TO authenticated;
DROP POLICY IF EXISTS "Parties read disputes" ON disputes;
CREATE POLICY "Parties read disputes" ON disputes FOR SELECT TO authenticated
USING (buyer_id = auth.uid() OR is_order_seller(order_id) OR is_staff());

CREATE OR REPLACE FUNCTION create_order_payouts(p_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO seller_payouts (order_id, seller_id, gross, commission, net, rate_bps)
  SELECT p_order_id, x.seller_id, x.gross, x.commission, x.gross - x.commission,
         CASE WHEN x.gross > 0 THEN (x.commission * 10000 / x.gross) ELSE 0 END
  FROM (
    SELECT oi.seller_id,
           sum(oi.line_total)::integer AS gross,
           sum(round(oi.line_total * COALESCE(cr.rate_bps, 800) / 10000.0))::integer AS commission
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    LEFT JOIN commission_rules cr ON cr.template = p.template
    WHERE oi.order_id = p_order_id AND oi.seller_id IS NOT NULL
    GROUP BY oi.seller_id
  ) x
  ON CONFLICT (order_id, seller_id) DO NOTHING;
END;
$$;
REVOKE EXECUTE ON FUNCTION create_order_payouts(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION admin_set_order_status(p_order_id uuid, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_current text;
  v_ok boolean;
BEGIN
  IF NOT (has_role('moderator') OR has_role('finance') OR has_role('admin') OR has_role('super_admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT status INTO v_current FROM orders WHERE id = p_order_id FOR UPDATE;
  IF v_current IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;

  v_ok := (v_current IN ('placed','awaiting_payment') AND p_status = 'confirmed')
    OR (v_current = 'confirmed' AND p_status = 'packed')
    OR (v_current = 'packed' AND p_status = 'shipped')
    OR (v_current = 'shipped' AND p_status = 'delivered')
    OR (v_current IN ('placed','awaiting_payment','confirmed','packed') AND p_status = 'cancelled');
  IF NOT v_ok THEN RAISE EXCEPTION 'Invalid status change'; END IF;

  IF p_status = 'cancelled' THEN
    UPDATE products p SET stock = p.stock + oi.quantity
    FROM order_items oi WHERE oi.order_id = p_order_id AND oi.product_id = p.id AND p.stock IS NOT NULL;
  END IF;

  UPDATE orders SET status = p_status, updated_at = now(),
    delivered_at = CASE WHEN p_status = 'delivered' THEN now() ELSE delivered_at END,
    escrow_status = CASE WHEN p_status = 'delivered' THEN 'held' ELSE escrow_status END
  WHERE id = p_order_id;

  IF p_status = 'delivered' THEN PERFORM create_order_payouts(p_order_id); END IF;

  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'order.status', 'orders', p_order_id::text, jsonb_build_object('from', v_current, 'to', p_status));
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_set_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_order_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION confirm_order_received(p_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_status text;
BEGIN
  SELECT status INTO v_status FROM orders
  WHERE id = p_order_id AND buyer_id = auth.uid() AND buyer_confirmed_at IS NULL FOR UPDATE;
  IF v_status IS NULL OR v_status NOT IN ('shipped','delivered') THEN
    RAISE EXCEPTION 'Order cannot be confirmed';
  END IF;
  UPDATE orders SET status = 'delivered', buyer_confirmed_at = now(), updated_at = now(),
    delivered_at = COALESCE(delivered_at, now()),
    escrow_status = CASE WHEN escrow_status IN ('not_funded','held') THEN 'held' ELSE escrow_status END
  WHERE id = p_order_id;
  PERFORM create_order_payouts(p_order_id);
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'order.buyer_confirmed', 'orders', p_order_id::text, '{}'::jsonb);
END;
$$;
REVOKE EXECUTE ON FUNCTION confirm_order_received(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION confirm_order_received(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION open_dispute(p_order_id uuid, p_reason text, p_details text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_reason NOT IN ('not_received','damaged','not_as_described','wrong_item','other') THEN RAISE EXCEPTION 'Invalid reason'; END IF;
  IF p_details IS NULL OR char_length(trim(p_details)) NOT BETWEEN 10 AND 1000 THEN RAISE EXCEPTION 'Invalid details'; END IF;
  IF NOT EXISTS (SELECT 1 FROM orders WHERE id = p_order_id AND buyer_id = auth.uid()
                 AND status IN ('shipped','delivered') AND escrow_status NOT IN ('released','refunded')) THEN
    RAISE EXCEPTION 'Dispute not allowed';
  END IF;
  IF EXISTS (SELECT 1 FROM disputes WHERE order_id = p_order_id AND status = 'open') THEN
    RAISE EXCEPTION 'Dispute already open';
  END IF;
  INSERT INTO disputes (order_id, buyer_id, reason, details) VALUES (p_order_id, auth.uid(), p_reason, trim(p_details))
  RETURNING id INTO v_id;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'dispute.open', 'orders', p_order_id::text, jsonb_build_object('reason', p_reason));
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION open_dispute(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION open_dispute(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION admin_release_payout(p_payout_id uuid, p_reference text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_order uuid;
BEGIN
  IF NOT (has_role('finance') OR has_role('admin') OR has_role('super_admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_reference IS NOT NULL AND char_length(p_reference) > 120 THEN RAISE EXCEPTION 'Reference too long'; END IF;
  SELECT order_id INTO v_order FROM seller_payouts WHERE id = p_payout_id AND status = 'held' FOR UPDATE;
  IF v_order IS NULL THEN RAISE EXCEPTION 'Payout not held'; END IF;
  IF EXISTS (SELECT 1 FROM disputes WHERE order_id = v_order AND status = 'open') THEN RAISE EXCEPTION 'Order has open dispute'; END IF;
  UPDATE seller_payouts SET status = 'released', released_at = now(), released_by = auth.uid(), reference = NULLIF(trim(p_reference), '')
  WHERE id = p_payout_id;
  IF NOT EXISTS (SELECT 1 FROM seller_payouts WHERE order_id = v_order AND status = 'held') THEN
    UPDATE orders SET escrow_status = 'released', updated_at = now() WHERE id = v_order;
  END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'payout.release', 'seller_payouts', p_payout_id::text, jsonb_build_object('order', v_order));
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_release_payout(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_release_payout(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION admin_resolve_dispute(p_dispute_id uuid, p_decision text, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_order uuid;
BEGIN
  IF NOT (has_role('moderator') OR has_role('finance') OR has_role('admin') OR has_role('super_admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_decision NOT IN ('refunded','released') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
  IF p_note IS NULL OR char_length(trim(p_note)) NOT BETWEEN 3 AND 500 THEN RAISE EXCEPTION 'Invalid note'; END IF;
  UPDATE disputes SET status = p_decision, resolution_note = trim(p_note), resolved_at = now(), resolved_by = auth.uid()
  WHERE id = p_dispute_id AND status = 'open' RETURNING order_id INTO v_order;
  IF v_order IS NULL THEN RAISE EXCEPTION 'Dispute not open'; END IF;

  IF p_decision = 'refunded' THEN
    UPDATE seller_payouts SET status = 'refunded' WHERE order_id = v_order AND status = 'held';
    UPDATE orders SET escrow_status = 'refunded', updated_at = now() WHERE id = v_order;
  ELSE
    UPDATE seller_payouts SET status = 'released', released_at = now(), released_by = auth.uid()
    WHERE order_id = v_order AND status = 'held';
    UPDATE orders SET escrow_status = 'released', updated_at = now()
    WHERE id = v_order AND EXISTS (SELECT 1 FROM seller_payouts WHERE order_id = v_order);
  END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'dispute.resolve', 'disputes', p_dispute_id::text, jsonb_build_object('decision', p_decision, 'order', v_order));
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_resolve_dispute(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_resolve_dispute(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION admin_set_commission(p_template text, p_rate_bps integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (has_role('admin') OR has_role('super_admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_rate_bps IS NULL OR p_rate_bps NOT BETWEEN 0 AND 5000 THEN RAISE EXCEPTION 'Invalid rate'; END IF;
  UPDATE commission_rules SET rate_bps = p_rate_bps, updated_at = now() WHERE template = p_template;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown template'; END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'commission.set', 'commission_rules', p_template, jsonb_build_object('rate_bps', p_rate_bps));
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_set_commission(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_commission(text, integer) TO authenticated;