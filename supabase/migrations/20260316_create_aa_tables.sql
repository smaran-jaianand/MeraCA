-- ─── Account Aggregator tables (idempotent — safe to re-run) ─────────────────
-- Strategy: CREATE TABLE IF NOT EXISTS with full schema for new tables,
-- then ALTER TABLE ADD COLUMN IF NOT EXISTS for any pre-existing tables.

-- ── financial_accounts ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS financial_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

ALTER TABLE financial_accounts
  ADD COLUMN IF NOT EXISTS user_id        UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS bank           TEXT        DEFAULT '',
  ADD COLUMN IF NOT EXISTS account_number TEXT,
  ADD COLUMN IF NOT EXISTS account_type   TEXT        DEFAULT 'savings',
  ADD COLUMN IF NOT EXISTS balance        NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency       TEXT        DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS ifsc_code      TEXT,
  ADD COLUMN IF NOT EXISTS holder_name    TEXT,
  ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at     TIMESTAMPTZ DEFAULT NOW();

-- ── transactions ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS user_id       UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS account_id    UUID        REFERENCES financial_accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS date          DATE,
  ADD COLUMN IF NOT EXISTS description   TEXT,
  ADD COLUMN IF NOT EXISTS amount        NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS category      TEXT,
  ADD COLUMN IF NOT EXISTS type          TEXT,
  ADD COLUMN IF NOT EXISTS created_at    TIMESTAMPTZ DEFAULT NOW();

-- ── loans ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

ALTER TABLE loans
  ADD COLUMN IF NOT EXISTS user_id        UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS bank           TEXT        DEFAULT '',
  ADD COLUMN IF NOT EXISTS loan_type      TEXT        DEFAULT '',
  ADD COLUMN IF NOT EXISTS principal      NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS outstanding    NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS emi            NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS interest_rate  NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS tenure_months  INT,
  ADD COLUMN IF NOT EXISTS start_date     DATE,
  ADD COLUMN IF NOT EXISTS end_date       DATE,
  ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ DEFAULT NOW();

-- ── investments ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS investments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

ALTER TABLE investments
  ADD COLUMN IF NOT EXISTS user_id          UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS bank             TEXT        DEFAULT '',
  ADD COLUMN IF NOT EXISTS investment_type  TEXT        DEFAULT '',
  ADD COLUMN IF NOT EXISTS name             TEXT,
  ADD COLUMN IF NOT EXISTS invested_amount  NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_value    NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS interest_rate    NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS maturity_date    DATE,
  ADD COLUMN IF NOT EXISTS created_at       TIMESTAMPTZ DEFAULT NOW();

-- ─── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_financial_accounts_user ON financial_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user       ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_account    ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date       ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_loans_user              ON loans(user_id);
CREATE INDEX IF NOT EXISTS idx_investments_user        ON investments(user_id);

-- ─── Row Level Security ───────────────────────────────────────────────────────
ALTER TABLE financial_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans               ENABLE ROW LEVEL SECURITY;
ALTER TABLE investments         ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own financial_accounts" ON financial_accounts;
DROP POLICY IF EXISTS "own transactions"        ON transactions;
DROP POLICY IF EXISTS "own loans"               ON loans;
DROP POLICY IF EXISTS "own investments"         ON investments;

CREATE POLICY "own financial_accounts" ON financial_accounts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own transactions" ON transactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own loans" ON loans
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own investments" ON investments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ─── updated_at trigger ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_financial_accounts_updated_at ON financial_accounts;
CREATE TRIGGER trg_financial_accounts_updated_at
  BEFORE UPDATE ON financial_accounts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
