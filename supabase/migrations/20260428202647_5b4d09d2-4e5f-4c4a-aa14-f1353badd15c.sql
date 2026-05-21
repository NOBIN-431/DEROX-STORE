-- Add referral system fields to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS referred_by uuid,
  ADD COLUMN IF NOT EXISTS exp integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS referral_count integer NOT NULL DEFAULT 0;

-- Generate a short unique referral code
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_code text;
  exists_count int;
BEGIN
  LOOP
    new_code := 'DRX-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 6));
    SELECT count(*) INTO exists_count FROM public.profiles WHERE referral_code = new_code;
    EXIT WHEN exists_count = 0;
  END LOOP;
  RETURN new_code;
END;
$$;

-- Backfill referral codes for existing users
UPDATE public.profiles
SET referral_code = public.generate_referral_code()
WHERE referral_code IS NULL;

-- Update handle_new_user to assign referral_code and process referrals
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_ref_code text;
  v_referrer_id uuid;
  v_new_code text;
BEGIN
  v_new_code := public.generate_referral_code();
  v_ref_code := NEW.raw_user_meta_data ->> 'referral_code';

  IF v_ref_code IS NOT NULL AND length(trim(v_ref_code)) > 0 THEN
    SELECT user_id INTO v_referrer_id
    FROM public.profiles
    WHERE upper(referral_code) = upper(trim(v_ref_code))
    LIMIT 1;
  END IF;

  INSERT INTO public.profiles (user_id, email, full_name, referral_code, referred_by)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    v_new_code,
    v_referrer_id
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');

  -- Reward referrer with EXP + count
  IF v_referrer_id IS NOT NULL AND v_referrer_id <> NEW.id THEN
    UPDATE public.profiles
    SET exp = exp + 100,
        referral_count = referral_count + 1
    WHERE user_id = v_referrer_id;
  END IF;

  RETURN NEW;
END;
$$;

-- Ensure trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Allow public read of minimal referral info (so leaderboard / code lookup if needed) - keep restricted: no extra policy needed since signup uses SECURITY DEFINER trigger.
