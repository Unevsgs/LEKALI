/*
# Seller trust profiles

Sellers can link their Facebook page/profile and write a short store bio. Lekali staff verify the
Facebook link so buyers can check that a store is run by a real person or business.

1. Modified tables
- `seller_profiles`
  - `facebook_url` (text, optional) - must be an https facebook.com link
  - `facebook_verified` (boolean) - set ONLY by staff via `admin_set_facebook_verified`
  - `bio` (text, optional, <= 500 chars)
2. Security
- Sellers may update `facebook_url` and `bio` on their own row (column grants). `facebook_verified` is not client-writable.
- Trigger resets `facebook_verified` whenever the Facebook link changes, so a verified badge cannot be moved to another page.
- `get_public_store(slug, seller)` - public read of only the safe store fields plus stats (anon + authenticated).
- `admin_set_facebook_verified(user, verified)` - moderators/admins, audited.
*/

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_profiles' AND column_name='facebook_url') THEN
    ALTER TABLE seller_profiles ADD COLUMN facebook_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_profiles' AND column_name='facebook_verified') THEN
    ALTER TABLE seller_profiles ADD COLUMN facebook_verified boolean NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seller_profiles' AND column_name='bio') THEN
    ALTER TABLE seller_profiles ADD COLUMN bio text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='seller_profiles_facebook_url_check') THEN
    ALTER TABLE seller_profiles ADD CONSTRAINT seller_profiles_facebook_url_check
      CHECK (facebook_url IS NULL OR (char_length(facebook_url) <= 200 AND facebook_url ~ '^https://(www\.|m\.|web\.)?facebook\.com/[A-Za-z0-9._/?=&%-]{2,}$'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='seller_profiles_bio_check') THEN
    ALTER TABLE seller_profiles ADD CONSTRAINT seller_profiles_bio_check CHECK (bio IS NULL OR char_length(bio) <= 500);
  END IF;
END $$;

GRANT UPDATE (facebook_url, bio) ON seller_profiles TO authenticated;

CREATE OR REPLACE FUNCTION reset_facebook_verified()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.facebook_url IS DISTINCT FROM OLD.facebook_url THEN
    NEW.facebook_verified := false;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION reset_facebook_verified() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS seller_profiles_reset_facebook ON seller_profiles;
CREATE TRIGGER seller_profiles_reset_facebook BEFORE UPDATE ON seller_profiles
FOR EACH ROW EXECUTE FUNCTION reset_facebook_verified();

CREATE OR REPLACE FUNCTION get_public_store(p_slug text DEFAULT NULL, p_seller uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s seller_profiles%ROWTYPE;
BEGIN
  SELECT * INTO s FROM seller_profiles
  WHERE (p_slug IS NOT NULL AND store_slug = p_slug) OR (p_slug IS NULL AND user_id = p_seller)
  LIMIT 1;
  IF NOT FOUND OR NOT s.verified THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'seller_id', s.user_id,
    'store_name', s.store_name,
    'store_slug', s.store_slug,
    'seller_type', s.seller_type,
    'bio', s.bio,
    'facebook_url', s.facebook_url,
    'facebook_verified', s.facebook_verified,
    'kyc_verified', s.kyc_status = 'approved',
    'pan_registered', s.pan_vat_number IS NOT NULL,
    'phone_verified', COALESCE((SELECT phone_verified FROM profiles WHERE id = s.user_id), false),
    'vacation_mode', s.vacation_mode,
    'member_since', s.created_at,
    'live_listings', (SELECT count(*) FROM products WHERE seller_id = s.user_id AND active AND NOT blocked),
    'completed_orders', (SELECT count(DISTINCT oi.order_id) FROM order_items oi JOIN orders o ON o.id = oi.order_id
                         WHERE oi.seller_id = s.user_id AND o.status = 'delivered'),
    'rating', (SELECT round(avg(rating)::numeric, 1) FROM products WHERE seller_id = s.user_id AND reviews > 0)
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION get_public_store(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_public_store(text, uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION admin_set_facebook_verified(p_user uuid, p_verified boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (has_role('moderator') OR has_role('admin') OR has_role('super_admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE seller_profiles SET facebook_verified = p_verified
  WHERE user_id = p_user AND (NOT p_verified OR facebook_url IS NOT NULL);
  IF NOT FOUND THEN RAISE EXCEPTION 'No Facebook link to verify'; END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'seller.facebook_verified', 'seller_profiles', p_user::text, jsonb_build_object('verified', p_verified));
END;
$$;
REVOKE EXECUTE ON FUNCTION admin_set_facebook_verified(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_facebook_verified(uuid, boolean) TO authenticated;