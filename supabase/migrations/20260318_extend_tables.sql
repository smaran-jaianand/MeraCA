-- ─── Script 3: Extend existing tables with richer columns ────────────────────
-- Safe to re-run — all ADD COLUMN IF NOT EXISTS

-- ── financial_accounts ────────────────────────────────────────────────────────
ALTER TABLE financial_accounts
  ADD COLUMN IF NOT EXISTS opening_balance  NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS computed_balance NUMERIC(15,2) DEFAULT 0;

-- Backfill computed_balance from existing balance field
UPDATE financial_accounts SET computed_balance = balance WHERE computed_balance = 0;

-- ── transactions ──────────────────────────────────────────────────────────────
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS value_date          DATE,
  ADD COLUMN IF NOT EXISTS merchant_name       TEXT,
  ADD COLUMN IF NOT EXISTS payment_method      TEXT DEFAULT 'UPI',
  ADD COLUMN IF NOT EXISTS reference_number    TEXT,
  ADD COLUMN IF NOT EXISTS balance_after       NUMERIC(15,2),
  ADD COLUMN IF NOT EXISTS is_recurring        BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS linked_loan_id      UUID REFERENCES loans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS linked_investment_id UUID REFERENCES investments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tags                TEXT[],
  ADD COLUMN IF NOT EXISTS notes               TEXT,
  ADD COLUMN IF NOT EXISTS updated_at          TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_transactions_loan       ON transactions(linked_loan_id) WHERE linked_loan_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_investment ON transactions(linked_investment_id) WHERE linked_investment_id IS NOT NULL;

-- ── loans ─────────────────────────────────────────────────────────────────────
ALTER TABLE loans
  ADD COLUMN IF NOT EXISTS loan_account_number    TEXT,
  ADD COLUMN IF NOT EXISTS status                 TEXT DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS disbursement_date      DATE,
  ADD COLUMN IF NOT EXISTS outstanding_principal  NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS amount_paid_to_date    NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS interest_type          TEXT DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS benchmark_rate         TEXT,
  ADD COLUMN IF NOT EXISTS emi_day                INT DEFAULT 5,
  ADD COLUMN IF NOT EXISTS next_emi_date          DATE,
  ADD COLUMN IF NOT EXISTS total_interest_payable NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS processing_fee         NUMERIC(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prepayment_penalty_pct NUMERIC(5,2)  DEFAULT 0,
  ADD COLUMN IF NOT EXISTS collateral             TEXT,
  ADD COLUMN IF NOT EXISTS co_borrower            TEXT,
  ADD COLUMN IF NOT EXISTS lender_contact         TEXT,
  ADD COLUMN IF NOT EXISTS updated_at             TIMESTAMPTZ DEFAULT NOW();

DROP TRIGGER IF EXISTS trg_loans_updated_at ON loans;
CREATE OR REPLACE FUNCTION set_loans_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;
CREATE TRIGGER trg_loans_updated_at
  BEFORE UPDATE ON loans FOR EACH ROW EXECUTE FUNCTION set_loans_updated_at();

-- ── investments ───────────────────────────────────────────────────────────────
ALTER TABLE investments
  ADD COLUMN IF NOT EXISTS status                 TEXT DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS absolute_return        NUMERIC(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS xirr                   NUMERIC(8,4)  DEFAULT 0,
  ADD COLUMN IF NOT EXISTS start_date             DATE,
  ADD COLUMN IF NOT EXISTS is_recurring           BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS recurring_amount       NUMERIC(15,2),
  ADD COLUMN IF NOT EXISTS recurring_day          INT,
  ADD COLUMN IF NOT EXISTS next_installment_date  DATE,
  ADD COLUMN IF NOT EXISTS details                JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS updated_at             TIMESTAMPTZ DEFAULT NOW();

DROP TRIGGER IF EXISTS trg_investments_updated_at ON investments;
CREATE OR REPLACE FUNCTION set_investments_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;
CREATE TRIGGER trg_investments_updated_at
  BEFORE UPDATE ON investments FOR EACH ROW EXECUTE FUNCTION set_investments_updated_at();
