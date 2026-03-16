-- ─── Script 5: Triggers ───────────────────────────────────────────────────────
-- Run AFTER Script 4.
-- 1. Auto-updates financial_accounts.computed_balance on any transaction change.
-- 2. Auto-updates goals.current_amount when a tagged transaction changes.

-- ── computed_balance trigger ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_account_computed_balance()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_account_id UUID;
BEGIN
  v_account_id := COALESCE(NEW.account_id, OLD.account_id);
  IF v_account_id IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;

  UPDATE financial_accounts
  SET computed_balance = opening_balance + COALESCE((
    SELECT SUM(CASE WHEN type = 'credit' THEN amount ELSE -amount END)
    FROM transactions
    WHERE account_id = v_account_id
  ), 0)
  WHERE id = v_account_id;

  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS trg_update_balance_on_tx ON transactions;
CREATE TRIGGER trg_update_balance_on_tx
  AFTER INSERT OR UPDATE OR DELETE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_account_computed_balance();

-- ── goal current_amount trigger ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_goal_current_amount()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_goal_id UUID;
BEGIN
  -- Handle both the old and new goal linkage (in case goal_id changes)
  v_goal_id := COALESCE(NEW.linked_goal_id, OLD.linked_goal_id);
  IF v_goal_id IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;

  UPDATE goals
  SET current_amount = COALESCE((
    SELECT SUM(amount)
    FROM transactions
    WHERE linked_goal_id = v_goal_id AND type = 'debit'
  ), 0)
  WHERE id = v_goal_id;

  -- If goal_id changed, also update the old goal
  IF OLD.linked_goal_id IS NOT NULL AND OLD.linked_goal_id <> COALESCE(NEW.linked_goal_id, '00000000-0000-0000-0000-000000000000'::UUID) THEN
    UPDATE goals
    SET current_amount = COALESCE((
      SELECT SUM(amount)
      FROM transactions
      WHERE linked_goal_id = OLD.linked_goal_id AND type = 'debit'
    ), 0)
    WHERE id = OLD.linked_goal_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS trg_update_goal_on_tx ON transactions;
CREATE TRIGGER trg_update_goal_on_tx
  AFTER INSERT OR UPDATE OR DELETE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_goal_current_amount();

-- ── budget_envelopes actual_amount trigger ────────────────────────────────────
CREATE OR REPLACE FUNCTION update_budget_actual()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_month TEXT;
  v_user UUID;
  v_cat TEXT;
BEGIN
  v_month := TO_CHAR(COALESCE(NEW.date, OLD.date), 'YYYY-MM');
  v_user  := COALESCE(NEW.user_id, OLD.user_id);
  v_cat   := COALESCE(NEW.category, OLD.category);

  IF v_user IS NULL OR v_cat IS NULL OR v_month IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  UPDATE budget_envelopes
  SET actual_amount = COALESCE((
    SELECT SUM(amount)
    FROM transactions
    WHERE user_id = v_user
      AND category = v_cat
      AND type = 'debit'
      AND TO_CHAR(date, 'YYYY-MM') = v_month
  ), 0)
  WHERE user_id = v_user AND category = v_cat AND month = v_month;

  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS trg_update_budget_on_tx ON transactions;
CREATE TRIGGER trg_update_budget_on_tx
  AFTER INSERT OR UPDATE OR DELETE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_budget_actual();
