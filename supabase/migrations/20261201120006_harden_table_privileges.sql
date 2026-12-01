/*
# Harden table privileges

1. Summary
   The platform's default privileges had granted ALL on every new public table to
   the `anon` and `authenticated` roles, which overrode the intended column-level
   write restrictions (e.g. a user could have set their own `is_blocked`,
   `phone_verified`, `kyc_status` or `verified` flags). This migration revokes
   those broad grants and re-grants only what each table's policies need.

2. Changes per table
   - provinces / districts / municipalities: SELECT for anon + authenticated only.
   - profiles: SELECT; UPDATE only (full_name, phone, avatar_url, preferred_lang). Rows are created by the signup trigger.
   - admin_roles, audit_logs: SELECT only (changes go through grant_role / revoke_role).
   - seller_profiles: SELECT; INSERT/UPDATE only content columns (never kyc_status / verified).
   - kyc_documents: SELECT, DELETE; INSERT only (doc_type, storage_path).
   - addresses: SELECT, DELETE; INSERT/UPDATE of address content columns. `is_default`
     is set by `set_default_address()` or automatically for a user's first address.
   - otp_attempts: no client access at all (server-only via the SMS hook).
   - anon loses every privilege except reading the location tables.

3. Function change
   - validate_address now marks a user's first address as default automatically.
*/

REVOKE ALL ON provinces, districts, municipalities, profiles, admin_roles, audit_logs,
  seller_profiles, kyc_documents, addresses, otp_attempts FROM anon, authenticated;

GRANT SELECT ON provinces, districts, municipalities TO anon, authenticated;

GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url, preferred_lang) ON profiles TO authenticated;

GRANT SELECT ON admin_roles TO authenticated;
GRANT SELECT ON audit_logs TO authenticated;

GRANT SELECT ON seller_profiles TO authenticated;
GRANT INSERT (store_name, store_slug, seller_type, pan_vat_number, business_address, vacation_mode) ON seller_profiles TO authenticated;
GRANT UPDATE (store_name, store_slug, seller_type, pan_vat_number, business_address, vacation_mode) ON seller_profiles TO authenticated;

GRANT SELECT, DELETE ON kyc_documents TO authenticated;
GRANT INSERT (doc_type, storage_path) ON kyc_documents TO authenticated;

GRANT SELECT, DELETE ON addresses TO authenticated;
GRANT INSERT (label, recipient_name, phone, province_id, district_id, municipality_id, municipality_name, ward, street, landmark) ON addresses TO authenticated;
GRANT UPDATE (label, recipient_name, phone, province_id, district_id, municipality_id, municipality_name, ward, street, landmark) ON addresses TO authenticated;

CREATE OR REPLACE FUNCTION validate_address()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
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
  IF TG_OP = 'INSERT' THEN
    IF (SELECT count(*) FROM addresses WHERE user_id = NEW.user_id) >= 10 THEN
      RAISE EXCEPTION 'Address limit reached';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM addresses WHERE user_id = NEW.user_id) THEN
      NEW.is_default := true;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
