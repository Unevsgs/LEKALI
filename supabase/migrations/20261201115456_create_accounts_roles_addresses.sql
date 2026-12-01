/*
# Accounts, roles, sellers, KYC, addresses, OTP log, audit log

Plain English: everything needed for people to have a Lekali account, save
delivery addresses, and (later) become verified sellers. Staff roles live in
their own table that only the server can change.

1. New Tables
- `profiles`: one per user (auto-created on signup). full_name, phone (+977),
  avatar_url, preferred_lang, phone_verified (server-only), is_blocked (server-only)
- `admin_roles`: user_id + role (buyer, seller, rider, moderator, finance, admin,
  super_admin). Server-only writes.
- `seller_profiles`: store_name, store_slug, seller_type, PAN/VAT, business_address,
  vacation_mode. kyc_status and verified are server-only.
- `kyc_documents`: uploaded ID/business documents (path in private storage);
  status and review fields are server-only.
- `addresses`: Province -> District -> Municipality -> Ward -> street/landmark,
  one default per user, max 10 per user.
- `otp_attempts`: log of SMS codes sent, used for rate limiting (server-only).
- `audit_logs`: who did what, when (readable by staff only).

2. Functions & Triggers
- `has_role(role)`: does the signed-in user hold this role?
- `is_staff()`: admin, super_admin, moderator, finance or support staff check
- `grant_role(user, role)` / `revoke_role(user, role)`: super_admin only, audited
- `set_default_address(id)`: atomically switch the default address
- `handle_new_user`: creates the profile on signup, copies a verified +977 phone
- `sync_user_phone`: keeps profile phone verified when phone sign-in confirms it
- `validate_address`: district must belong to province, municipality to district,
  ward within range, max 10 addresses
- `touch_updated_at`, `reset_phone_verified`

3. Security
- RLS enabled on every table
- Column-level grants: users can only edit their own content columns; roles,
  verification, KYC status, block flags and ownership are never client-writable
- Owner columns default to auth.uid()
- Staff can read profiles, seller profiles, KYC docs and audit logs

4. Notes
1. No client INSERT/DELETE on profiles (created by trigger, removed with the account).
2. Role/KYC changes go through SECURITY DEFINER functions that check the caller.
*/

-- ---------- helpers ----------
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text CHECK (full_name IS NULL OR char_length(full_name) <= 80),
  phone text CHECK (phone IS NULL OR phone ~ '^\+977(98|97)[0-9]{8}$'),
  avatar_url text CHECK (avatar_url IS NULL OR char_length(avatar_url) <= 500),
  preferred_lang text NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en','ne')),
  phone_verified boolean NOT NULL DEFAULT false,
  is_blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION reset_phone_verified()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.phone IS DISTINCT FROM OLD.phone AND current_user IN ('authenticated','anon') THEN
    NEW.phone_verified := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_touch ON profiles;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
DROP TRIGGER IF EXISTS profiles_reset_phone ON profiles;
CREATE TRIGGER profiles_reset_phone BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION reset_phone_verified();

-- ---------- roles ----------
CREATE TABLE IF NOT EXISTS admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('buyer','seller','rider','moderator','finance','admin','super_admin')),
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
CREATE INDEX IF NOT EXISTS admin_roles_user_idx ON admin_roles(user_id);

CREATE OR REPLACE FUNCTION has_role(p_role text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM admin_roles WHERE user_id = auth.uid() AND role = p_role);
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_roles
    WHERE user_id = auth.uid() AND role IN ('moderator','finance','admin','super_admin')
  );
$$;

REVOKE EXECUTE ON FUNCTION has_role(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION is_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION has_role(text) TO authenticated;
GRANT EXECUTE ON FUNCTION is_staff() TO authenticated;

-- ---------- audit log ----------
CREATE TABLE IF NOT EXISTS audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs(entity, entity_id);

-- ---------- role management (super_admin only) ----------
CREATE OR REPLACE FUNCTION grant_role(p_user uuid, p_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_roles WHERE user_id = auth.uid() AND role = 'super_admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF p_role NOT IN ('buyer','seller','rider','moderator','finance','admin','super_admin') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;
  INSERT INTO admin_roles (user_id, role, granted_by) VALUES (p_user, p_role, auth.uid())
  ON CONFLICT (user_id, role) DO NOTHING;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'role.grant', 'user', p_user::text, jsonb_build_object('role', p_role));
END;
$$;

CREATE OR REPLACE FUNCTION revoke_role(p_user uuid, p_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_roles WHERE user_id = auth.uid() AND role = 'super_admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF p_user = auth.uid() AND p_role = 'super_admin' THEN
    RAISE EXCEPTION 'Cannot remove your own super_admin role';
  END IF;
  DELETE FROM admin_roles WHERE user_id = p_user AND role = p_role;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), 'role.revoke', 'user', p_user::text, jsonb_build_object('role', p_role));
END;
$$;

REVOKE EXECUTE ON FUNCTION grant_role(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION revoke_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION grant_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_role(uuid, text) TO authenticated;

-- ---------- seller profiles ----------
CREATE TABLE IF NOT EXISTS seller_profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  store_name text NOT NULL CHECK (char_length(store_name) BETWEEN 2 AND 80),
  store_slug text NOT NULL CHECK (store_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(store_slug) <= 60),
  seller_type text NOT NULL DEFAULT 'individual' CHECK (seller_type IN ('individual','business')),
  pan_vat_number text CHECK (pan_vat_number IS NULL OR pan_vat_number ~ '^[0-9]{9}$'),
  business_address text CHECK (business_address IS NULL OR char_length(business_address) <= 300),
  vacation_mode boolean NOT NULL DEFAULT false,
  kyc_status text NOT NULL DEFAULT 'not_submitted' CHECK (kyc_status IN ('not_submitted','submitted','approved','rejected')),
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS seller_profiles_slug_key ON seller_profiles (lower(store_slug));
DROP TRIGGER IF EXISTS seller_profiles_touch ON seller_profiles;
CREATE TRIGGER seller_profiles_touch BEFORE UPDATE ON seller_profiles FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------- KYC documents ----------
CREATE TABLE IF NOT EXISTS kyc_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  doc_type text NOT NULL CHECK (doc_type IN ('citizenship_front','citizenship_back','pan_certificate','vat_certificate','company_registration')),
  storage_path text NOT NULL CHECK (char_length(storage_path) <= 300),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewer_note text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kyc_documents_user_idx ON kyc_documents(user_id);

-- ---------- addresses ----------
CREATE TABLE IF NOT EXISTS addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'home' CHECK (label IN ('home','work','other')),
  recipient_name text NOT NULL CHECK (char_length(recipient_name) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (phone ~ '^\+977(98|97)[0-9]{8}$'),
  province_id smallint NOT NULL REFERENCES provinces(id),
  district_id smallint NOT NULL REFERENCES districts(id),
  municipality_id integer REFERENCES municipalities(id),
  municipality_name text NOT NULL CHECK (char_length(municipality_name) BETWEEN 2 AND 80),
  ward smallint NOT NULL CHECK (ward BETWEEN 1 AND 40),
  street text NOT NULL CHECK (char_length(street) BETWEEN 2 AND 160),
  landmark text CHECK (landmark IS NULL OR char_length(landmark) <= 160),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS addresses_user_idx ON addresses(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS addresses_one_default ON addresses(user_id) WHERE is_default;

CREATE OR REPLACE FUNCTION validate_address()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_muni municipalities%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM districts WHERE id = NEW.district_id AND province_id = NEW.province_id) THEN
    RAISE EXCEPTION 'District does not belong to province';
  END IF;
  IF NEW.municipality_id IS NOT NULL THEN
    SELECT * INTO v_muni FROM municipalities WHERE id = NEW.municipality_id;
    IF NOT FOUND OR v_muni.district_id <> NEW.district_id THEN
      RAISE EXCEPTION 'Municipality does not belong to district';
    END IF;
    IF NEW.ward > v_muni.wards THEN
      RAISE EXCEPTION 'Ward out of range';
    END IF;
    NEW.municipality_name := v_muni.name;
  END IF;
  IF TG_OP = 'INSERT' AND (SELECT count(*) FROM addresses WHERE user_id = NEW.user_id) >= 10 THEN
    RAISE EXCEPTION 'Address limit reached';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION validate_address() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS addresses_validate ON addresses;
CREATE TRIGGER addresses_validate BEFORE INSERT OR UPDATE ON addresses FOR EACH ROW EXECUTE FUNCTION validate_address();

CREATE OR REPLACE FUNCTION set_default_address(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM addresses WHERE id = p_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Address not found';
  END IF;
  UPDATE addresses SET is_default = false WHERE user_id = auth.uid() AND is_default AND id <> p_id;
  UPDATE addresses SET is_default = true WHERE id = p_id AND user_id = auth.uid();
END;
$$;
REVOKE EXECUTE ON FUNCTION set_default_address(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_default_address(uuid) TO authenticated;

-- ---------- OTP attempts (server only) ----------
CREATE TABLE IF NOT EXISTS otp_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone text NOT NULL,
  provider text,
  success boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS otp_attempts_phone_idx ON otp_attempts(phone, created_at DESC);

-- ---------- new user + phone sync triggers ----------
CREATE OR REPLACE FUNCTION normalize_np_phone(p text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p IS NULL THEN NULL
    WHEN ('+' || ltrim(p, '+')) ~ '^\+977(98|97)[0-9]{8}$' THEN '+' || ltrim(p, '+')
    ELSE NULL
  END;
$$;

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_phone text := normalize_np_phone(NEW.phone);
BEGIN
  INSERT INTO profiles (id, full_name, phone, phone_verified)
  VALUES (
    NEW.id,
    left(nullif(trim(NEW.raw_user_meta_data->>'full_name'), ''), 80),
    v_phone,
    v_phone IS NOT NULL AND NEW.phone_confirmed_at IS NOT NULL
  )
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO admin_roles (user_id, role) VALUES (NEW.id, 'buyer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION sync_user_phone()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_phone text := normalize_np_phone(NEW.phone);
BEGIN
  IF NEW.phone_confirmed_at IS NOT NULL AND v_phone IS NOT NULL THEN
    UPDATE profiles SET phone = v_phone, phone_verified = true WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION sync_user_phone() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
DROP TRIGGER IF EXISTS on_auth_user_phone_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_phone_confirmed AFTER UPDATE OF phone_confirmed_at, phone ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_user_phone();

-- ---------- RLS ----------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_attempts ENABLE ROW LEVEL SECURITY;

-- profiles
GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url, preferred_lang) ON profiles TO authenticated;
DROP POLICY IF EXISTS "Users read own profile" ON profiles;
CREATE POLICY "Users read own profile" ON profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR is_staff());
DROP POLICY IF EXISTS "Users update own profile" ON profiles;
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- admin_roles (read only for clients)
GRANT SELECT ON admin_roles TO authenticated;
DROP POLICY IF EXISTS "Users read own roles" ON admin_roles;
CREATE POLICY "Users read own roles" ON admin_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_staff());

-- audit_logs (staff read only)
GRANT SELECT ON audit_logs TO authenticated;
GRANT SELECT, INSERT ON audit_logs TO service_role;
DROP POLICY IF EXISTS "Staff read audit logs" ON audit_logs;
CREATE POLICY "Staff read audit logs" ON audit_logs FOR SELECT TO authenticated USING (is_staff());

-- seller_profiles
GRANT SELECT ON seller_profiles TO authenticated;
GRANT INSERT (store_name, store_slug, seller_type, pan_vat_number, business_address) ON seller_profiles TO authenticated;
GRANT UPDATE (store_name, seller_type, pan_vat_number, business_address, vacation_mode) ON seller_profiles TO authenticated;
DROP POLICY IF EXISTS "Sellers read own store" ON seller_profiles;
CREATE POLICY "Sellers read own store" ON seller_profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_staff());
DROP POLICY IF EXISTS "Users create own store" ON seller_profiles;
CREATE POLICY "Users create own store" ON seller_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Sellers update own store" ON seller_profiles;
CREATE POLICY "Sellers update own store" ON seller_profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- kyc_documents
GRANT SELECT, DELETE ON kyc_documents TO authenticated;
GRANT INSERT (doc_type, storage_path) ON kyc_documents TO authenticated;
DROP POLICY IF EXISTS "Users read own KYC docs" ON kyc_documents;
CREATE POLICY "Users read own KYC docs" ON kyc_documents FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_staff());
DROP POLICY IF EXISTS "Users upload own KYC docs" ON kyc_documents;
CREATE POLICY "Users upload own KYC docs" ON kyc_documents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND storage_path LIKE auth.uid()::text || '/%');
DROP POLICY IF EXISTS "Users delete own pending KYC docs" ON kyc_documents;
CREATE POLICY "Users delete own pending KYC docs" ON kyc_documents FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND status = 'pending');

-- addresses
GRANT SELECT, DELETE ON addresses TO authenticated;
GRANT INSERT (label, recipient_name, phone, province_id, district_id, municipality_id, municipality_name, ward, street, landmark, is_default) ON addresses TO authenticated;
GRANT UPDATE (label, recipient_name, phone, province_id, district_id, municipality_id, municipality_name, ward, street, landmark, is_default) ON addresses TO authenticated;
DROP POLICY IF EXISTS "Users read own addresses" ON addresses;
CREATE POLICY "Users read own addresses" ON addresses FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Users add own addresses" ON addresses;
CREATE POLICY "Users add own addresses" ON addresses FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Users update own addresses" ON addresses;
CREATE POLICY "Users update own addresses" ON addresses FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Users delete own addresses" ON addresses;
CREATE POLICY "Users delete own addresses" ON addresses FOR DELETE TO authenticated USING (user_id = auth.uid());

-- otp_attempts: no client access; edge function uses service_role
GRANT SELECT, INSERT ON otp_attempts TO service_role;
