-- ─── Script 4: New tables ──────────────────────────────────────────────────────
-- Run AFTER Script 3. Creates goals, loan_emi_schedule, investment_history,
-- recurring_expenses, budget_envelopes — then adds FK columns that reference goals.

-- ── goals ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS goals (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name                TEXT        NOT NULL,
  goal_type           TEXT        NOT NULL DEFAULT 'other',
  description         TEXT,
  target_amount       NUMERIC(15,2) NOT NULL DEFAULT 0,
  current_amount      NUMERIC(15,2) NOT NULL DEFAULT 0,
  monthly_target      NUMERIC(15,2) DEFAULT 0,
  target_date         DATE,
  priority            INT         NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  status              TEXT        NOT NULL DEFAULT 'active',
  icon                TEXT        DEFAULT 'flag',
  color               TEXT        DEFAULT '#2962FF',
  linked_investment_ids UUID[]    DEFAULT '{}',
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_user ON goals(user_id);

ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own goals" ON goals;
CREATE POLICY "own goals" ON goals
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION set_goals_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_goals_updated_at ON goals;
CREATE TRIGGER trg_goals_updated_at
  BEFORE UPDATE ON goals FOR EACH ROW EXECUTE FUNCTION set_goals_updated_at();

-- ── Add goal FK columns to transactions & investments (now that goals exists) ──
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS linked_goal_id UUID REFERENCES goals(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_goal ON transactions(linked_goal_id) WHERE linked_goal_id IS NOT NULL;

ALTER TABLE investments
  ADD COLUMN IF NOT EXISTS linked_goal_id UUID REFERENCES goals(id) ON DELETE SET NULL;

-- ── loan_emi_schedule ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS loan_emi_schedule (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id              UUID        NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  user_id              UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  installment_number   INT         NOT NULL,
  due_date             DATE        NOT NULL,
  emi_amount           NUMERIC(15,2) NOT NULL,
  principal_component  NUMERIC(15,2) NOT NULL,
  interest_component   NUMERIC(15,2) NOT NULL,
  outstanding_after    NUMERIC(15,2) NOT NULL,
  status               TEXT        NOT NULL DEFAULT 'pending',
  paid_date            DATE,
  transaction_id       UUID        REFERENCES transactions(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emi_schedule_loan   ON loan_emi_schedule(loan_id);
CREATE INDEX IF NOT EXISTS idx_emi_schedule_user   ON loan_emi_schedule(user_id);
CREATE INDEX IF NOT EXISTS idx_emi_schedule_due    ON loan_emi_schedule(due_date);
CREATE INDEX IF NOT EXISTS idx_emi_schedule_status ON loan_emi_schedule(status);

ALTER TABLE loan_emi_schedule ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own loan_emi_schedule" ON loan_emi_schedule;
CREATE POLICY "own loan_emi_schedule" ON loan_emi_schedule
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── investment_history ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS investment_history (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  investment_id   UUID          NOT NULL REFERENCES investments(id) ON DELETE CASCADE,
  user_id         UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recorded_date   DATE          NOT NULL,
  units_held      NUMERIC(15,6),
  nav_or_price    NUMERIC(15,4),
  market_value    NUMERIC(15,2) NOT NULL,
  transaction_id  UUID          REFERENCES transactions(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inv_history_investment ON investment_history(investment_id);
CREATE INDEX IF NOT EXISTS idx_inv_history_user       ON investment_history(user_id);
CREATE INDEX IF NOT EXISTS idx_inv_history_date       ON investment_history(recorded_date DESC);

ALTER TABLE investment_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own investment_history" ON investment_history;
CREATE POLICY "own investment_history" ON investment_history
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── recurring_expenses ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS recurring_expenses (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name              TEXT        NOT NULL,
  expense_type      TEXT        NOT NULL DEFAULT 'other',
  amount            NUMERIC(15,2) NOT NULL,
  frequency         TEXT        NOT NULL DEFAULT 'monthly',
  due_day           INT         NOT NULL DEFAULT 1 CHECK (due_day BETWEEN 1 AND 31),
  next_due_date     DATE,
  last_paid_date    DATE,
  is_automated      BOOLEAN     NOT NULL DEFAULT FALSE,
  payment_method    TEXT        DEFAULT 'UPI',
  linked_loan_id    UUID        REFERENCES loans(id) ON DELETE SET NULL,
  linked_account_id UUID        REFERENCES financial_accounts(id) ON DELETE SET NULL,
  notes             TEXT,
  is_active         BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recurring_user ON recurring_expenses(user_id);

ALTER TABLE recurring_expenses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own recurring_expenses" ON recurring_expenses;
CREATE POLICY "own recurring_expenses" ON recurring_expenses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION set_recurring_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_recurring_updated_at ON recurring_expenses;
CREATE TRIGGER trg_recurring_updated_at
  BEFORE UPDATE ON recurring_expenses FOR EACH ROW EXECUTE FUNCTION set_recurring_updated_at();

-- ── budget_envelopes ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS budget_envelopes (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month            TEXT          NOT NULL,   -- YYYY-MM
  category         TEXT          NOT NULL,
  envelope_type    TEXT          NOT NULL DEFAULT 'want',
  budgeted_amount  NUMERIC(15,2) NOT NULL DEFAULT 0,
  actual_amount    NUMERIC(15,2) NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (user_id, month, category)
);

CREATE INDEX IF NOT EXISTS idx_budget_user  ON budget_envelopes(user_id);
CREATE INDEX IF NOT EXISTS idx_budget_month ON budget_envelopes(month DESC);

ALTER TABLE budget_envelopes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own budget_envelopes" ON budget_envelopes;
CREATE POLICY "own budget_envelopes" ON budget_envelopes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
