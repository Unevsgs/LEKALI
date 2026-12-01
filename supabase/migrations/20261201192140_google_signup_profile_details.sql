/*
# Google sign-up profile details

New accounts created with Google now get their name and profile photo copied into the Lekali profile.

1. Functions
- `handle_new_user` reads `full_name` or `name`, and `avatar_url` or `picture` from the Google account
  (only when https). Everything else unchanged.
2. Security
- No policy or grant changes.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  v_phone text := normalize_np_phone(NEW.phone);
  v_avatar text := COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture');
BEGIN
  IF v_avatar IS NOT NULL AND (v_avatar !~ '^https://' OR char_length(v_avatar) > 500) THEN v_avatar := NULL; END IF;
  INSERT INTO profiles (id, full_name, phone, phone_verified, avatar_url)
  VALUES (
    NEW.id,
    left(nullif(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name')), ''), 80),
    v_phone,
    v_phone IS NOT NULL AND NEW.phone_confirmed_at IS NOT NULL,
    v_avatar
  )
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO admin_roles (user_id, role) VALUES (NEW.id, 'buyer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;