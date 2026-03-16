-- Create phone_users table
CREATE TABLE IF NOT EXISTS phone_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  phone TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create otp_codes table
CREATE TABLE IF NOT EXISTS otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  otp TEXT NOT NULL,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS on both tables
ALTER TABLE phone_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_codes ENABLE ROW LEVEL SECURITY;

-- RLS Policy: users can view their own phone profile
CREATE POLICY "users access own profile"
ON phone_users
FOR SELECT
USING (auth.uid() = id);

-- RLS Policy: allow inserting/updating own phone profile
CREATE POLICY "users insert own profile"
ON phone_users
FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY "users update own profile"
ON phone_users
FOR UPDATE
USING (auth.uid() = id);

-- RLS Policy: allow service role to access OTP codes (for API usage)
CREATE POLICY "users access own otp"
ON otp_codes
FOR SELECT
USING (true);

-- Create function to generate OTP
CREATE OR REPLACE FUNCTION generate_fake_otp(phone_input TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  otp_code TEXT;
BEGIN
  -- Generate random 6 digit OTP
  otp_code := floor(random() * 900000 + 100000)::TEXT;

  INSERT INTO otp_codes (phone, otp, expires_at)
  VALUES (phone_input, otp_code, NOW() + INTERVAL '5 minutes');

  RETURN otp_code;
END;
$$;

-- Create function to verify OTP
CREATE OR REPLACE FUNCTION verify_fake_otp(phone_input TEXT, otp_input TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  valid BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1
    FROM otp_codes
    WHERE phone = phone_input
    AND otp = otp_input
    AND expires_at > NOW()
  ) INTO valid;

  RETURN valid;
END;
$$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_otp_codes_phone ON otp_codes(phone);
CREATE INDEX IF NOT EXISTS idx_otp_codes_expires_at ON otp_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_phone_users_phone ON phone_users(phone);
