import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { PERSONAS } from '@/lib/aa/personas';
import { buildPersonaData } from '@/lib/aa/personaBuilder';

const SEED_SECRET = process.env.SEED_SECRET ?? '';
const DEMO_EMAIL_SUFFIX = '@demo.test';

export async function POST(req: NextRequest) {
  // ── Auth guard ─────────────────────────────────────────────────────────────
  const auth = req.headers.get('authorization') ?? '';
  if (!SEED_SECRET || auth !== `Bearer ${SEED_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const reset = body?.reset === true;
  const admin = supabaseAdmin;

  // ── Optional reset: delete existing demo users (cascade clears all rows) ──
  if (reset) {
    const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const demoUsers = users.filter(u => u.email?.endsWith(DEMO_EMAIL_SUFFIX));
    for (const u of demoUsers) {
      await admin.auth.admin.deleteUser(u.id);
    }
  }

  const seededUsers: Record<string, unknown>[] = [];

  for (const persona of PERSONAS) {
    try {
      // ── Create auth user ─────────────────────────────────────────────────
      const { data: authData, error: authErr } = await admin.auth.admin.createUser({
        email: persona.email,
        password: 'Demo@12345',
        email_confirm: true,
        user_metadata: { full_name: persona.name },
      });

      if (authErr || !authData.user) {
        console.error(`[seed] Failed to create user ${persona.email}:`, authErr?.message);
        continue;
      }

      const userId = authData.user.id;
      const data = buildPersonaData(persona, userId);

      // ── Insert in FK-safe order ──────────────────────────────────────────

      // 1. financial_account
      const { error: accErr } = await admin.from('financial_accounts').upsert({
        id: data.account.id,
        user_id: userId,
        bank: data.account.bank,
        account_number: data.account.account_number,
        account_type: data.account.account_type,
        opening_balance: data.account.opening_balance,
        computed_balance: data.account.computed_balance,
        balance: data.account.balance,
        currency: data.account.currency,
        ifsc_code: data.account.ifsc_code,
        holder_name: data.account.holder_name,
      }, { onConflict: 'id' });
      if (accErr) console.error(`[seed] account error (${persona.name}):`, accErr.message);

      // 2. goals
      if (data.goals.length > 0) {
        const { error: goalErr } = await admin.from('goals').upsert(
          data.goals.map(g => ({
            id: g.id, user_id: userId, name: g.name, goal_type: g.goal_type,
            description: g.description, target_amount: g.target_amount,
            current_amount: g.current_amount, monthly_target: g.monthly_target,
            target_date: g.target_date, priority: g.priority, status: g.status,
            icon: g.icon, color: g.color, linked_investment_ids: g.linked_investment_ids,
          })),
          { onConflict: 'id' },
        );
        if (goalErr) console.error(`[seed] goals error (${persona.name}):`, goalErr.message);
      }

      // 3. loan
      if (data.loan) {
        const { error: loanErr } = await admin.from('loans').upsert({
          id: data.loan.id, user_id: userId, bank: data.loan.bank,
          loan_account_number: data.loan.loan_account_number,
          loan_type: data.loan.loan_type, status: data.loan.status,
          principal: data.loan.principal, outstanding: data.loan.outstanding,
          outstanding_principal: data.loan.outstanding_principal,
          amount_paid_to_date: data.loan.amount_paid_to_date,
          emi: data.loan.emi, emi_day: data.loan.emi_day,
          interest_rate: data.loan.interest_rate, interest_type: data.loan.interest_type,
          tenure_months: data.loan.tenure_months,
          disbursement_date: data.loan.disbursement_date,
          start_date: data.loan.start_date, end_date: data.loan.end_date,
          next_emi_date: data.loan.next_emi_date,
          total_interest_payable: data.loan.total_interest_payable,
          processing_fee: data.loan.processing_fee,
          prepayment_penalty_pct: data.loan.prepayment_penalty_pct,
          collateral: data.loan.collateral,
        }, { onConflict: 'id' });
        if (loanErr) console.error(`[seed] loan error (${persona.name}):`, loanErr.message);
      }

      // 4. investment
      if (data.investment) {
        const { error: invErr } = await admin.from('investments').upsert({
          id: data.investment.id, user_id: userId, bank: data.investment.bank,
          investment_type: data.investment.investment_type, name: data.investment.name,
          status: data.investment.status,
          invested_amount: data.investment.invested_amount,
          current_value: data.investment.current_value,
          absolute_return: data.investment.absolute_return,
          xirr: data.investment.xirr,
          interest_rate: data.investment.interest_rate,
          start_date: data.investment.start_date, maturity_date: data.investment.maturity_date,
          is_recurring: data.investment.is_recurring,
          recurring_amount: data.investment.recurring_amount,
          recurring_day: data.investment.recurring_day,
          next_installment_date: data.investment.next_installment_date,
          linked_goal_id: data.investment.linked_goal_id,
          details: data.investment.details,
        }, { onConflict: 'id' });
        if (invErr) console.error(`[seed] investment error (${persona.name}):`, invErr.message);
      }

      // 5. transactions (batch in 100-row chunks to stay within payload limits)
      const CHUNK = 100;
      for (let i = 0; i < data.transactions.length; i += CHUNK) {
        const chunk = data.transactions.slice(i, i + CHUNK).map(t => ({
          id: t.id, user_id: userId, account_id: t.account_id,
          date: t.date, value_date: t.value_date,
          description: t.description, merchant_name: t.merchant_name,
          amount: t.amount, category: t.category, type: t.type,
          payment_method: t.payment_method, reference_number: t.reference_number,
          balance_after: t.balance_after, is_recurring: t.is_recurring,
          linked_loan_id: t.linked_loan_id, linked_investment_id: t.linked_investment_id,
          linked_goal_id: t.linked_goal_id, tags: t.tags, notes: t.notes,
        }));
        const { error: txErr } = await admin.from('transactions').upsert(chunk, { onConflict: 'id' });
        if (txErr) console.error(`[seed] tx chunk error (${persona.name}):`, txErr.message);
      }

      // 6. loan_emi_schedule
      if (data.emiSchedule.length > 0) {
        for (let i = 0; i < data.emiSchedule.length; i += CHUNK) {
          const chunk = data.emiSchedule.slice(i, i + CHUNK).map(r => ({
            id: r.id, loan_id: r.loan_id, user_id: userId,
            installment_number: r.installment_number, due_date: r.due_date,
            emi_amount: r.emi_amount, principal_component: r.principal_component,
            interest_component: r.interest_component, outstanding_after: r.outstanding_after,
            status: r.status, paid_date: r.paid_date, transaction_id: r.transaction_id,
          }));
          const { error: schErr } = await admin.from('loan_emi_schedule').upsert(chunk, { onConflict: 'id' });
          if (schErr) console.error(`[seed] emi_schedule error (${persona.name}):`, schErr.message);
        }
      }

      // 7. investment_history
      if (data.invHistory.length > 0) {
        for (let i = 0; i < data.invHistory.length; i += CHUNK) {
          const chunk = data.invHistory.slice(i, i + CHUNK).map(h => ({
            id: h.id, investment_id: h.investment_id, user_id: userId,
            recorded_date: h.recorded_date, units_held: h.units_held,
            nav_or_price: h.nav_or_price, market_value: h.market_value,
            transaction_id: h.transaction_id,
          }));
          const { error: hErr } = await admin.from('investment_history').upsert(chunk, { onConflict: 'id' });
          if (hErr) console.error(`[seed] inv_history error (${persona.name}):`, hErr.message);
        }
      }

      // 8. recurring_expenses
      if (data.recurring.length > 0) {
        const { error: recErr } = await admin.from('recurring_expenses').upsert(
          data.recurring.map(r => ({
            id: r.id, user_id: userId, name: r.name, expense_type: r.expense_type,
            amount: r.amount, frequency: r.frequency, due_day: r.due_day,
            next_due_date: r.next_due_date, last_paid_date: r.last_paid_date,
            is_automated: r.is_automated, payment_method: r.payment_method,
            linked_loan_id: r.linked_loan_id, linked_account_id: r.linked_account_id,
            notes: r.notes, is_active: r.is_active,
          })),
          { onConflict: 'id' },
        );
        if (recErr) console.error(`[seed] recurring error (${persona.name}):`, recErr.message);
      }

      // 9. budget_envelopes
      if (data.budgets.length > 0) {
        const { error: budgErr } = await admin.from('budget_envelopes').upsert(
          data.budgets.map(b => ({
            id: b.id, user_id: userId, month: b.month, category: b.category,
            envelope_type: b.envelope_type, budgeted_amount: b.budgeted_amount,
            actual_amount: b.actual_amount,
          })),
          { onConflict: 'id' },
        );
        if (budgErr) console.error(`[seed] budget error (${persona.name}):`, budgErr.message);
      }

      // 10. bank_details
      const { error: bdErr } = await admin.from('bank_details').upsert({
        user_id: userId,
        phone: persona.phone,
        bank: persona.bank,
        account_id: data.account.id,
        account_number: data.account.account_number,
        ifsc_code: data.account.ifsc_code,
        holder_name: data.account.holder_name,
        is_active: true,
        consent_session_id: null,
      }, { onConflict: 'user_id' });
      if (bdErr) console.error(`[seed] bank_details error (${persona.name}):`, bdErr.message);

      seededUsers.push({
        name: persona.name,
        email: persona.email,
        userId,
        bank: persona.bank,
        txCount: data.transactions.length,
        emiCount: data.emiSchedule.length,
        invHistoryCount: data.invHistory.length,
        loan: data.loan?.loan_type ?? null,
        investment: data.investment?.investment_type ?? null,
        goalsCount: data.goals.length,
        finalBalance: data.account.computed_balance,
      });
    } catch (err) {
      console.error(`[seed] unexpected error for ${persona.name}:`, err);
    }
  }

  return NextResponse.json({ seeded: seededUsers.length, users: seededUsers });
}
