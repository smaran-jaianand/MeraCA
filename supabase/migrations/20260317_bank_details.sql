-- ─── bank_details: links a verified phone number to a connected bank account ──
-- Uses ADD COLUMN IF NOT EXISTS so it's safe even if the table was pre-created.

ALTER TABLE bank_details
  ADD COLUMN IF NOT EXISTS id               UUID         NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS user_id          UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS phone            TEXT         NOT NULL,
  ADD COLUMN IF NOT EXISTS bank             TEXT         NOT NULL,
  ADD COLUMN IF NOT EXISTS account_id       UUID         REFERENCES financial_accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_number   TEXT,
  ADD COLUMN IF NOT EXISTS ifsc_code        TEXT,
  ADD COLUMN IF NOT EXISTS holder_name      TEXT,
  ADD COLUMN IF NOT EXISTS is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS consent_session_id TEXT,
  ADD COLUMN IF NOT EXISTS linked_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW();

-- Primary key (safe to add only if the table has none yet)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'bank_details'::regclass AND contype = 'p'
  ) THEN
    ALTER TABLE bank_details ADD PRIMARY KEY (id);
  END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bank_details_user_id ON bank_details(user_id);
CREATE INDEX IF NOT EXISTS idx_bank_details_phone   ON bank_details(phone);

-- RLS
ALTER TABLE bank_details ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own bank_details" ON bank_details;
CREATE POLICY "own bank_details" ON bank_details
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Updated-at trigger
CREATE OR REPLACE FUNCTION set_bank_details_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_bank_details_updated_at ON bank_details;
CREATE TRIGGER trg_bank_details_updated_at
  BEFORE UPDATE ON bank_details
  FOR EACH ROW EXECUTE FUNCTION set_bank_details_updated_at();
