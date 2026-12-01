/*
# Make set_default_address a privileged function

1. Summary
   `is_default` on addresses is no longer client-writable, so the function that
   switches the default address now runs with owner rights. It still only touches
   rows where user_id = auth.uid().
2. Security
   - SECURITY DEFINER with fixed search_path.
   - EXECUTE revoked from PUBLIC and anon; granted to authenticated.
*/

CREATE OR REPLACE FUNCTION set_default_address(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM addresses WHERE id = p_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Address not found';
  END IF;
  UPDATE addresses SET is_default = false WHERE user_id = auth.uid() AND is_default AND id <> p_id;
  UPDATE addresses SET is_default = true WHERE id = p_id AND user_id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION set_default_address(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_default_address(uuid) TO authenticated;
