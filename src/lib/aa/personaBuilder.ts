import { randomUUID } from 'crypto';
import type {
  PersonaConfig,
  PersonaLoanConfig,
  PersonaInvestmentConfig,
} from './personas';

// ─── DB row types ─────────────────────────────────────────────────────────────

export interface AccountRow {
  id: string; user_id: string; bank: string; account_number: string;
  account_type: string; opening_balance: number; computed_balance: number;
  balance: number; currency: string; ifsc_code: string; holder_name: string;
}

export interface TxRow {
  id: string; user_id: string; account_id: string;
  date: string; value_date: string;
  description: string; merchant_name: string;
  amount: number; category: string; type: 'debit' | 'credit';
  payment_method: string; reference_number: string; balance_after: number;
  is_recurring: boolean;
  linked_loan_id: string | null;
  linked_investment_id: string | null;
  linked_goal_id: string | null;
  tags: string[]; notes: string | null;
}

export interface LoanRow {
  id: string; user_id: string; bank: string; loan_account_number: string;
  loan_type: string; status: string;
  principal: number; outstanding: number; outstanding_principal: number;
  amount_paid_to_date: number;
  emi: number; emi_day: number;
  interest_rate: number; interest_type: string;
  tenure_months: number;
  disbursement_date: string; start_date: string; end_date: string;
  next_emi_date: string;
  total_interest_payable: number;
  processing_fee: number; prepayment_penalty_pct: number;
  benchmark_rate: string | null;
  collateral: string | null; co_borrower: string | null; lender_contact: string;
}

export interface EmiScheduleRow {
  id: string; loan_id: string; user_id: string;
  installment_number: number; due_date: string;
  emi_amount: number; principal_component: number; interest_component: number;
  outstanding_after: number;
  status: 'paid' | 'pending' | 'overdue';
  paid_date: string | null; transaction_id: string | null;
}

export interface InvestmentRow {
  id: string; user_id: string; bank: string;
  investment_type: string; name: string; status: string;
  invested_amount: number; current_value: number;
  absolute_return: number; xirr: number; interest_rate: number;
  start_date: string; maturity_date: string;
  is_recurring: boolean; recurring_amount: number | null; recurring_day: number | null;
  next_installment_date: string | null;
  linked_goal_id: string | null;
  details: Record<string, unknown>;
}

export interface InvHistoryRow {
  id: string; investment_id: string; user_id: string;
  recorded_date: string; units_held: number | null;
  nav_or_price: number | null; market_value: number;
  transaction_id: string | null;
}

export interface GoalRow {
  id: string; user_id: string; name: string; goal_type: string;
  description: string; target_amount: number; current_amount: number;
  monthly_target: number; target_date: string; priority: number;
  status: string; icon: string; color: string;
  linked_investment_ids: string[];
}

export interface RecurringRow {
  id: string; user_id: string; name: string; expense_type: string;
  amount: number; frequency: string; due_day: number;
  next_due_date: string; last_paid_date: string | null;
  is_automated: boolean; payment_method: string;
  linked_loan_id: string | null; linked_account_id: string;
  notes: string | null; is_active: boolean;
}

export interface BudgetRow {
  id: string; user_id: string; month: string; category: string;
  envelope_type: string; budgeted_amount: number; actual_amount: number;
}

export interface PersonaData {
  account: AccountRow;
  transactions: TxRow[];
  loan: LoanRow | null;
  emiSchedule: EmiScheduleRow[];
  investment: InvestmentRow | null;
  invHistory: InvHistoryRow[];
  goals: GoalRow[];
  recurring: RecurringRow[];
  budgets: BudgetRow[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function seededRng(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  return () => { h ^= h << 13; h ^= h >> 17; h ^= h << 5; return (h >>> 0) / 0xffffffff; };
}

function randInt(rng: () => number, min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randFloat(rng: () => number, min: number, max: number) {
  return min + rng() * (max - min);
}

function randChoice<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function isoDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + n);
  return r;
}

function clampToMonth(year: number, month: number, day: number): Date {
  const maxDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, maxDay));
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function utr(rng: () => number): string {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return Array.from({ length: 16 }, () => chars[Math.floor(rng() * chars.length)]).join('');
}

function round2(n: number) { return Math.round(n * 100) / 100; }

const BANK_IFSC: Record<string, string> = {
  HDFC: 'HDFC0', ICICI: 'ICIC0', SBI: 'SBIN0', Axis: 'UTIB0',
};

// ─── Transaction pools per category ──────────────────────────────────────────

const TX_POOL: Record<string, { merchants: string[]; range: [number, number] }> = {
  food:          { merchants: ['Swiggy', 'Zomato', 'BigBasket', 'DMart', 'Café Coffee Day', 'McDonald\'s', 'Domino\'s Pizza', 'Haldiram\'s'], range: [80, 1800] },
  shopping:      { merchants: ['Amazon', 'Flipkart', 'Myntra', 'Reliance Digital', 'Croma', 'Nykaa', 'Decathlon'], range: [200, 12000] },
  transport:     { merchants: ['Ola', 'Uber', 'Metro Card Recharge', 'HP Petrol Pump', 'IRCTC', 'IndiGo Airlines', 'Rapido'], range: [50, 6000] },
  subscription:  { merchants: ['Netflix', 'Spotify', 'Amazon Prime', 'Hotstar', 'YouTube Premium', 'GitHub', 'Notion'], range: [100, 1499] },
  utilities:     { merchants: ['BESCOM', 'BWSSB Water Board', 'Piped Gas', 'Airtel Broadband', 'BSNL', 'LPG Booking'], range: [200, 5000] },
  health:        { merchants: ['Apollo Pharmacy', 'Fortis Hospital', 'Practo', 'HealthifyMe', 'PharmEasy', 'Bajaj Allianz Health'], range: [150, 18000] },
  entertainment: { merchants: ['BookMyShow', 'PVR Cinemas', 'Steam Games', 'Kindle', 'Lenskart'], range: [200, 3000] },
  rent:          { merchants: ['Rent Payment — PG', 'Rent Transfer', 'Housing.com Rent'], range: [5000, 50000] },
};

const SPEND_CATS_BY_PROFILE: Record<string, string[]> = {
  frugal:   ['food', 'transport', 'utilities', 'food', 'health'],
  moderate: ['food', 'food', 'transport', 'shopping', 'entertainment', 'utilities', 'health'],
  heavy:    ['shopping', 'food', 'entertainment', 'shopping', 'transport', 'food', 'subscription', 'shopping'],
};

const TX_PER_MONTH: Record<string, [number, number]> = {
  frugal: [5, 10], moderate: [12, 20], heavy: [20, 30],
};

// ─── EMI calculation ──────────────────────────────────────────────────────────

function calcEmi(principal: number, annualRate: number, tenureMonths: number): number {
  const r = annualRate / 100 / 12;
  if (r === 0) return round2(principal / tenureMonths);
  return round2(principal * r * Math.pow(1 + r, tenureMonths) / (Math.pow(1 + r, tenureMonths) - 1));
}

function buildAmortization(
  loanId: string, userId: string, principal: number,
  annualRate: number, tenureMonths: number, emiAmount: number,
  disbursementDate: Date, emiDay: number,
): EmiScheduleRow[] {
  const schedule: EmiScheduleRow[] = [];
  const r = annualRate / 100 / 12;
  let outstanding = principal;
  const today = new Date();

  for (let i = 1; i <= tenureMonths; i++) {
    const d = addMonths(disbursementDate, i);
    const dueDate = clampToMonth(d.getFullYear(), d.getMonth(), emiDay);
    const interest = round2(outstanding * r);
    const prinComp = round2(Math.min(emiAmount - interest, outstanding));
    outstanding = round2(Math.max(0, outstanding - prinComp));

    const isPast = dueDate <= today;
    const isOverdue = isPast && dueDate < new Date(today.getFullYear(), today.getMonth(), 1);

    schedule.push({
      id: randomUUID(),
      loan_id: loanId,
      user_id: userId,
      installment_number: i,
      due_date: isoDate(dueDate),
      emi_amount: emiAmount,
      principal_component: prinComp,
      interest_component: interest,
      outstanding_after: outstanding,
      status: isPast ? (isOverdue ? 'overdue' : 'paid') : 'pending',
      paid_date: isPast ? isoDate(dueDate) : null,
      transaction_id: null, // filled in after transactions are built
    });
  }
  return schedule;
}

// ─── Main builder ─────────────────────────────────────────────────────────────

export function buildPersonaData(persona: PersonaConfig, userId: string): PersonaData {
  const rng = seededRng(`${persona.bank}:${persona.phone}`);
  const today = new Date();
  const MONTHS_BACK = 5;

  // ── Account ────────────────────────────────────────────────────────────────
  const accountId = randomUUID();
  const accNum = String(randInt(rng, 10000000, 99999999));
  const ifscSuffix = String(randInt(rng, 1000, 9999));

  const account: AccountRow = {
    id: accountId,
    user_id: userId,
    bank: persona.bank,
    account_number: accNum,
    account_type: 'savings',
    opening_balance: persona.openingBalance,
    computed_balance: persona.openingBalance, // updated at end
    balance: persona.openingBalance,
    currency: 'INR',
    ifsc_code: `${BANK_IFSC[persona.bank]}${ifscSuffix}`,
    holder_name: persona.name,
  };

  // ── Goals (built early — need IDs for transaction links) ──────────────────
  const goals: GoalRow[] = persona.goals.map((g) => {
    const targetDate = addMonths(today, g.targetMonthsFromNow);
    return {
      id: randomUUID(),
      user_id: userId,
      name: g.name,
      goal_type: g.type,
      description: '',
      target_amount: g.target,
      current_amount: 0, // computed below from tagged transactions
      monthly_target: g.monthlyContribution,
      target_date: isoDate(targetDate),
      priority: g.priority,
      status: 'active',
      icon: g.icon,
      color: g.color,
      linked_investment_ids: [],
    };
  });

  // ── Loan ───────────────────────────────────────────────────────────────────
  let loan: LoanRow | null = null;
  let emiSchedule: EmiScheduleRow[] = [];
  let loanEmiAmount = 0;

  if (persona.loan) {
    const lc: PersonaLoanConfig = persona.loan;
    const loanId = randomUUID();
    const emi = calcEmi(lc.principal, lc.interestRate, lc.tenureMonths);
    loanEmiAmount = emi;
    const disbDate = addMonths(today, -lc.disbursedMonthsAgo);
    const endDate = addMonths(disbDate, lc.tenureMonths);

    // Outstanding = remaining principal after paid installments
    const paidCount = Math.min(lc.disbursedMonthsAgo, lc.tenureMonths);
    const r = lc.interestRate / 100 / 12;
    let outstanding = lc.principal;
    let paidTotal = 0;
    let totalInterestPayable = 0;

    // Compute total interest payable
    {
      let tmp = lc.principal;
      for (let i = 0; i < lc.tenureMonths; i++) {
        totalInterestPayable += round2(tmp * r);
        tmp -= round2(emi - tmp * r);
      }
    }

    for (let i = 0; i < paidCount; i++) {
      const interest = round2(outstanding * r);
      const prinComp = round2(Math.min(emi - interest, outstanding));
      outstanding = round2(Math.max(0, outstanding - prinComp));
      paidTotal += emi;
    }

    const nextEmiDate = clampToMonth(
      today.getFullYear(), today.getMonth() + (today.getDate() <= lc.emiDay ? 0 : 1),
      lc.emiDay,
    );

    loan = {
      id: loanId,
      user_id: userId,
      bank: persona.bank,
      loan_account_number: `${persona.bank.toUpperCase()}-LN-${accNum}`,
      loan_type: lc.type,
      status: 'active',
      principal: lc.principal,
      outstanding: round2(outstanding),
      outstanding_principal: round2(outstanding),
      amount_paid_to_date: round2(paidTotal),
      emi,
      emi_day: lc.emiDay,
      interest_rate: lc.interestRate,
      interest_type: 'fixed',
      benchmark_rate: null as unknown as string,
      tenure_months: lc.tenureMonths,
      disbursement_date: isoDate(disbDate),
      start_date: isoDate(disbDate),
      end_date: isoDate(endDate),
      next_emi_date: isoDate(nextEmiDate),
      total_interest_payable: round2(totalInterestPayable),
      processing_fee: round2(lc.principal * 0.005),
      prepayment_penalty_pct: 2,
      collateral: lc.collateral ?? null,
      co_borrower: null,
      lender_contact: `${persona.bank} Home Loan Centre`,
    };

    emiSchedule = buildAmortization(
      loanId, userId, lc.principal, lc.interestRate, lc.tenureMonths, emi, disbDate, lc.emiDay,
    );
  }

  // ── Investment ────────────────────────────────────────────────────────────
  let investment: InvestmentRow | null = null;
  let invHistory: InvHistoryRow[] = [];
  // Map monthKey → { txId, nav } for SIP cross-reference
  const sipTxMap = new Map<string, { txId: string; nav: number }>();

  if (persona.investment) {
    const ic: PersonaInvestmentConfig = persona.investment;
    const invId = randomUUID();
    const startDate = addMonths(today, -ic.startedMonthsAgo);
    const maturity = ic.tenureMonths > 0 ? addMonths(startDate, ic.tenureMonths) : addMonths(today, 120);

    // Link first goal (if any) to this investment
    const linkedGoalId = goals.length > 0 ? goals[0].id : null;
    if (linkedGoalId) goals[0].linked_investment_ids = [invId];

    // Build investment history (monthly snapshots)
    let nav = 10;
    let units = 0;
    let totalInvested = 0;
    let cursor = new Date(startDate);
    cursor.setDate(1);

    while (cursor <= today) {
      const mk = monthKey(cursor);
      const monthlyRate = ic.rate / 100 / 12;

      if (ic.isRecurring && ic.recurringAmount) {
        // SIP: buy units at current NAV
        const unitsThisMonth = round2(ic.recurringAmount / Math.max(nav, 0.01));
        units = round2(units + unitsThisMonth);
        totalInvested += ic.recurringAmount;
        const sipTxId = randomUUID();
        sipTxMap.set(mk, { txId: sipTxId, nav: round2(nav) });

        invHistory.push({
          id: randomUUID(),
          investment_id: invId,
          user_id: userId,
          recorded_date: isoDate(clampToMonth(cursor.getFullYear(), cursor.getMonth(), ic.recurringDay ?? 7)),
          units_held: units,
          nav_or_price: round2(nav),
          market_value: round2(units * nav),
          transaction_id: sipTxId,
        });
      } else if (ic.type === 'fd' || ic.type === 'rd' || ic.type === 'ppf') {
        // FD/RD/PPF — value grows by compounding, no units
        const value = round2(ic.amount * Math.pow(1 + monthlyRate, ic.startedMonthsAgo - Math.max(0, ic.startedMonthsAgo - invHistory.length)));
        invHistory.push({
          id: randomUUID(),
          investment_id: invId,
          user_id: userId,
          recorded_date: isoDate(cursor),
          units_held: null,
          nav_or_price: null,
          market_value: value,
          transaction_id: null,
        });
        totalInvested = ic.amount;
      }

      // NAV grows each month
      nav = round2(nav * (1 + ic.rate / 100 / 12));
      cursor = addMonths(cursor, 1);
    }

    const finalValue = ic.isRecurring
      ? round2(units * nav)
      : round2(ic.amount * Math.pow(1 + ic.rate / 100 / 12, ic.startedMonthsAgo));
    const absReturn = round2(finalValue - totalInvested);
    const xirr = ic.startedMonthsAgo > 0
      ? round2(((finalValue / Math.max(totalInvested, 1)) ** (12 / ic.startedMonthsAgo) - 1) * 100)
      : 0;

    investment = {
      id: invId,
      user_id: userId,
      bank: persona.bank,
      investment_type: ic.type,
      name: ic.name,
      status: 'active',
      invested_amount: round2(totalInvested),
      current_value: finalValue,
      absolute_return: absReturn,
      xirr,
      interest_rate: ic.rate,
      start_date: isoDate(startDate),
      maturity_date: isoDate(maturity),
      is_recurring: ic.isRecurring,
      recurring_amount: ic.recurringAmount ?? null,
      recurring_day: ic.recurringDay ?? null,
      next_installment_date: ic.isRecurring ? isoDate(clampToMonth(today.getFullYear(), today.getMonth() + 1, ic.recurringDay ?? 7)) : null,
      linked_goal_id: linkedGoalId,
      details: ic.details ?? {},
    };
  }

  // ── Transactions (5 months) ────────────────────────────────────────────────
  const transactions: TxRow[] = [];

  // EMI transaction UUIDs indexed by monthKey (for schedule cross-reference)
  const emiTxByMonth = new Map<string, string>();

  for (let mBack = MONTHS_BACK; mBack >= 0; mBack--) {
    const mDate = addMonths(today, -mBack);
    const yr = mDate.getFullYear();
    const mo = mDate.getMonth();
    const mk = monthKey(mDate);
    const isCurrentMonth = mBack === 0;

    // 1. Salary credit on incomeDay
    const salaryDate = clampToMonth(yr, mo, persona.incomeDay);
    if (salaryDate <= today) {
      transactions.push({
        id: randomUUID(),
        user_id: userId,
        account_id: accountId,
        date: isoDate(salaryDate),
        value_date: isoDate(salaryDate),
        description: 'Salary Credit',
        merchant_name: 'Employer Payroll',
        amount: persona.incomeAmount,
        category: 'income',
        type: 'credit',
        payment_method: 'NEFT',
        reference_number: utr(rng),
        balance_after: 0, // filled later
        is_recurring: true,
        linked_loan_id: null,
        linked_investment_id: null,
        linked_goal_id: null,
        tags: ['salary'],
        notes: null,
      });
    }

    // 2. EMI debit (if loan exists)
    if (loan && persona.loan) {
      const emiDate = clampToMonth(yr, mo, persona.loan.emiDay);
      // Only generate if the loan was already disbursed and EMI date has passed
      const disbDate = new Date(loan.disbursement_date);
      if (emiDate > disbDate && emiDate <= today) {
        const txId = randomUUID();
        emiTxByMonth.set(mk, txId);
        const loanLabel = `${loan.bank} ${loan.loan_type.charAt(0).toUpperCase() + loan.loan_type.slice(1)} Loan EMI`;
        transactions.push({
          id: txId,
          user_id: userId,
          account_id: accountId,
          date: isoDate(emiDate),
          value_date: isoDate(emiDate),
          description: loanLabel,
          merchant_name: `${loan.bank} Bank`,
          amount: loan.emi,
          category: 'loan_emi',
          type: 'debit',
          payment_method: 'NACH',
          reference_number: utr(rng),
          balance_after: 0,
          is_recurring: true,
          linked_loan_id: loan.id,
          linked_investment_id: null,
          linked_goal_id: null,
          tags: ['emi', 'non-negotiable'],
          notes: null,
        });
      }
    }

    // 3. SIP debit (if investment is recurring)
    if (investment && persona.investment?.isRecurring && persona.investment.recurringDay) {
      const sipDate = clampToMonth(yr, mo, persona.investment.recurringDay);
      const invStart = new Date(investment.start_date);
      if (sipDate > invStart && sipDate <= today) {
        const sipRef = sipTxMap.get(mk);
        const txId = sipRef?.txId ?? randomUUID();
        transactions.push({
          id: txId,
          user_id: userId,
          account_id: accountId,
          date: isoDate(sipDate),
          value_date: isoDate(sipDate),
          description: `SIP — ${investment.name}`,
          merchant_name: investment.name,
          amount: persona.investment.recurringAmount ?? 0,
          category: 'investment',
          type: 'debit',
          payment_method: 'NACH',
          reference_number: utr(rng),
          balance_after: 0,
          is_recurring: true,
          linked_loan_id: null,
          linked_investment_id: investment.id,
          linked_goal_id: investment.linked_goal_id,
          tags: ['sip', 'investment'],
          notes: null,
        });
      }
    }

    // 4. Recurring non-negotiable expenses (skip loan_emi — handled above)
    for (const rec of persona.recurring) {
      if (rec.linkedLoan) continue; // already handled
      const recDate = clampToMonth(yr, mo, rec.day);
      if (recDate <= today) {
        const pool = TX_POOL[rec.type] ?? TX_POOL.utilities;
        transactions.push({
          id: randomUUID(),
          user_id: userId,
          account_id: accountId,
          date: isoDate(recDate),
          value_date: isoDate(recDate),
          description: rec.name,
          merchant_name: rec.name,
          amount: rec.amount,
          category: rec.type === 'subscription' ? 'subscription' : rec.type === 'rent' ? 'rent' : rec.type === 'insurance' ? 'health' : 'utilities',
          type: 'debit',
          payment_method: rec.method,
          reference_number: utr(rng),
          balance_after: 0,
          is_recurring: true,
          linked_loan_id: null,
          linked_investment_id: null,
          linked_goal_id: null,
          tags: ['recurring', 'non-negotiable'],
          notes: null,
        });
      }
    }

    // 5. Goal contributions (one debit per active goal per month)
    for (const goal of goals) {
      const gConf = persona.goals.find(g => g.name === goal.name);
      if (!gConf || mBack > gConf.monthsActive) continue;
      const contribDate = clampToMonth(yr, mo, 3);
      if (contribDate <= today) {
        transactions.push({
          id: randomUUID(),
          user_id: userId,
          account_id: accountId,
          date: isoDate(contribDate),
          value_date: isoDate(contribDate),
          description: `Savings — ${goal.name}`,
          merchant_name: 'Savings Transfer',
          amount: gConf.monthlyContribution,
          category: 'savings',
          type: 'debit',
          payment_method: 'UPI',
          reference_number: utr(rng),
          balance_after: 0,
          is_recurring: true,
          linked_loan_id: null,
          linked_investment_id: null,
          linked_goal_id: goal.id,
          tags: ['goal', 'savings'],
          notes: goal.name,
        });
      }
    }

    // 6. Random daily expenses
    const cats = SPEND_CATS_BY_PROFILE[persona.spendProfile];
    const [minTx, maxTx] = TX_PER_MONTH[persona.spendProfile];
    const txCount = randInt(rng, minTx, isCurrentMonth ? Math.floor(maxTx / 2) : maxTx);

    for (let t = 0; t < txCount; t++) {
      const cat = randChoice(rng, cats);
      const pool = TX_POOL[cat];
      const day = randInt(rng, 1, isCurrentMonth ? today.getDate() : new Date(yr, mo + 1, 0).getDate());
      const txDate = clampToMonth(yr, mo, day);
      if (txDate > today) continue;

      const [minA, maxA] = pool.range;
      const amount = round2(randFloat(rng, minA, maxA));

      transactions.push({
        id: randomUUID(),
        user_id: userId,
        account_id: accountId,
        date: isoDate(txDate),
        value_date: isoDate(txDate),
        description: randChoice(rng, pool.merchants),
        merchant_name: randChoice(rng, pool.merchants),
        amount,
        category: cat,
        type: 'debit',
        payment_method: randChoice(rng, ['UPI', 'UPI', 'card', 'UPI']),
        reference_number: utr(rng),
        balance_after: 0,
        is_recurring: false,
        linked_loan_id: null,
        linked_investment_id: null,
        linked_goal_id: null,
        tags: [],
        notes: null,
      });
    }
  }

  // ── Sort transactions and compute running balance ──────────────────────────
  transactions.sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));

  let running = persona.openingBalance;
  for (const tx of transactions) {
    running = round2(running + (tx.type === 'credit' ? tx.amount : -tx.amount));
    tx.balance_after = running;
  }
  account.computed_balance = running;
  account.balance = running;

  // ── Link EMI transactions to schedule rows ────────────────────────────────
  for (const row of emiSchedule) {
    const mk = row.due_date.slice(0, 7);
    const txId = emiTxByMonth.get(mk);
    if (txId && row.status === 'paid') {
      row.transaction_id = txId;
    }
  }

  // ── Update outstanding_principal based on schedule ────────────────────────
  if (loan && emiSchedule.length > 0) {
    const lastPaid = [...emiSchedule].reverse().find(r => r.status === 'paid');
    if (lastPaid) {
      loan.outstanding = lastPaid.outstanding_after;
      loan.outstanding_principal = lastPaid.outstanding_after;
    }
  }

  // ── Compute goals current_amount from tagged transactions ─────────────────
  const goalTotals = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.linked_goal_id && tx.type === 'debit') {
      goalTotals.set(tx.linked_goal_id, (goalTotals.get(tx.linked_goal_id) ?? 0) + tx.amount);
    }
  }
  for (const g of goals) {
    g.current_amount = round2(goalTotals.get(g.id) ?? 0);
  }

  // ── Recurring expense rows ─────────────────────────────────────────────────
  const recurring: RecurringRow[] = persona.recurring.map((rec): RecurringRow => {
    const nextDueDate = clampToMonth(today.getFullYear(), today.getMonth() + (today.getDate() <= rec.day ? 0 : 1), rec.day);
    const lastPaidDate = clampToMonth(today.getFullYear(), today.getMonth() - (today.getDate() < rec.day ? 1 : 0), rec.day);
    const amount = rec.linkedLoan ? (loan?.emi ?? 0) : rec.amount;

    return {
      id: randomUUID(),
      user_id: userId,
      name: rec.name,
      expense_type: rec.type,
      amount,
      frequency: 'monthly',
      due_day: rec.day,
      next_due_date: isoDate(nextDueDate),
      last_paid_date: isoDate(lastPaidDate),
      is_automated: rec.automated,
      payment_method: rec.method,
      linked_loan_id: rec.linkedLoan ? (loan?.id ?? null) : null,
      linked_account_id: accountId,
      notes: null,
      is_active: true,
    };
  });

  // ── Budget envelopes (last 4 months) ──────────────────────────────────────
  const budgets: BudgetRow[] = [];
  const allCategories = ['food', 'shopping', 'transport', 'subscription', 'utilities', 'health', 'entertainment', 'rent', 'loan_emi', 'investment', 'savings'];

  const BUDGET_ENVELOPE_TYPE: Record<string, string> = {
    food: 'non_negotiable', utilities: 'non_negotiable', health: 'non_negotiable',
    transport: 'non_negotiable', rent: 'non_negotiable', loan_emi: 'non_negotiable',
    shopping: 'want', entertainment: 'want', subscription: 'want',
    investment: 'savings', savings: 'savings',
  };

  const BUDGET_MULTIPLIERS: Record<string, Record<string, number>> = {
    frugal:   { food: 0.15, transport: 0.08, utilities: 0.05, health: 0.04, shopping: 0.05, entertainment: 0.03, subscription: 0.02 },
    moderate: { food: 0.18, transport: 0.10, utilities: 0.05, health: 0.05, shopping: 0.12, entertainment: 0.08, subscription: 0.05 },
    heavy:    { food: 0.20, transport: 0.12, utilities: 0.05, health: 0.05, shopping: 0.20, entertainment: 0.12, subscription: 0.08 },
  };

  for (let mBack = 3; mBack >= 0; mBack--) {
    const mDate = addMonths(today, -mBack);
    const mk = monthKey(mDate);
    const multipliers = BUDGET_MULTIPLIERS[persona.spendProfile];

    // Compute actual from transactions for this month
    const actualByCategory: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.date.startsWith(mk) && tx.type === 'debit') {
        actualByCategory[tx.category] = round2((actualByCategory[tx.category] ?? 0) + tx.amount);
      }
    }

    for (const cat of allCategories) {
      const actual = actualByCategory[cat] ?? 0;
      const budgeted = round2((multipliers[cat] ?? 0) * persona.incomeAmount);
      if (actual === 0 && budgeted === 0) continue;

      budgets.push({
        id: randomUUID(),
        user_id: userId,
        month: mk,
        category: cat,
        envelope_type: BUDGET_ENVELOPE_TYPE[cat] ?? 'want',
        budgeted_amount: budgeted,
        actual_amount: actual,
      });
    }
  }

  return {
    account,
    transactions,
    loan,
    emiSchedule,
    investment,
    invHistory,
    goals,
    recurring,
    budgets,
  };
}
