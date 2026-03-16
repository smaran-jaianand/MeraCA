import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Category → needs/wants classification
const NEEDS_CATEGORIES  = new Set(['food', 'utilities', 'health', 'transport']);
const WANTS_CATEGORIES  = new Set(['shopping', 'entertainment', 'subscription']);

function monthKey(dateStr: string) {
  // Returns "YYYY-MM" from a date string
  return dateStr.slice(0, 7);
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
}

export async function GET() {
  try {
    // ── Auth ───────────────────────────────────────────────────────────────
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // ── Fetch transactions (last 90 days) ──────────────────────────────────
    const since = new Date();
    since.setDate(since.getDate() - 90);

    const { data: rows, error } = await supabaseAdmin
      .from('transactions')
      .select('id, date, description, amount, category, type')
      .eq('user_id', user.id)
      .gte('date', since.toISOString().split('T')[0])
      .order('date', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const txns = rows ?? [];

    // ── Category breakdown (debits only) ──────────────────────────────────
    const categoryTotals: Record<string, number> = {};
    const categoryCount: Record<string, number> = {};
    for (const t of txns) {
      if (t.type !== 'debit') continue;
      categoryTotals[t.category] = (categoryTotals[t.category] ?? 0) + Number(t.amount);
      categoryCount[t.category]  = (categoryCount[t.category]  ?? 0) + 1;
    }
    const totalDebits = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
    const categoryBreakdown = Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        count: categoryCount[category],
        percentage: totalDebits > 0 ? (amount / totalDebits) * 100 : 0,
        type: NEEDS_CATEGORIES.has(category) ? 'need' : WANTS_CATEGORIES.has(category) ? 'want' : 'other',
      }));

    // ── Monthly trend (last 3 full months + current) ───────────────────────
    const monthMap: Record<string, { income: number; expenses: number }> = {};
    for (const t of txns) {
      const mk = monthKey(t.date);
      if (!monthMap[mk]) monthMap[mk] = { income: 0, expenses: 0 };
      if (t.type === 'credit') monthMap[mk].income   += Number(t.amount);
      else                     monthMap[mk].expenses += Number(t.amount);
    }
    const monthlyTrend = Object.entries(monthMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-4)
      .map(([ym, vals]) => ({
        month:    monthLabel(ym),
        ym,
        income:   vals.income,
        expenses: vals.expenses,
        savings:  vals.income - vals.expenses,
      }));

    // ── Top merchants by total spend ───────────────────────────────────────
    const merchantMap: Record<string, number> = {};
    for (const t of txns) {
      if (t.type !== 'debit') continue;
      merchantMap[t.description] = (merchantMap[t.description] ?? 0) + Number(t.amount);
    }
    const topMerchants = Object.entries(merchantMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, amount]) => ({ name, amount }));

    // ── Day-of-week spending pattern ───────────────────────────────────────
    const DOW_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dowTotals = Array(7).fill(0) as number[];
    const dowCounts = Array(7).fill(0) as number[];
    for (const t of txns) {
      if (t.type !== 'debit') continue;
      const dow = new Date(t.date).getDay();
      dowTotals[dow] += Number(t.amount);
      dowCounts[dow] += 1;
    }
    const weekdaySpending = DOW_NAMES.map((name, i) => ({
      day: name,
      total: dowTotals[i],
      count: dowCounts[i],
      avg: dowCounts[i] > 0 ? dowTotals[i] / dowCounts[i] : 0,
    }));

    // ── 50/30/20 rule (current month) ─────────────────────────────────────
    const now        = new Date();
    const currentMk  = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const currentTxns = txns.filter(t => monthKey(t.date) === currentMk);

    const currentIncome   = currentTxns.filter(t => t.type === 'credit').reduce((s, t) => s + Number(t.amount), 0);
    const currentNeeds    = currentTxns.filter(t => t.type === 'debit' && NEEDS_CATEGORIES.has(t.category)).reduce((s, t) => s + Number(t.amount), 0);
    const currentWants    = currentTxns.filter(t => t.type === 'debit' && WANTS_CATEGORIES.has(t.category)).reduce((s, t) => s + Number(t.amount), 0);
    const currentExpenses = currentTxns.filter(t => t.type === 'debit').reduce((s, t) => s + Number(t.amount), 0);
    const currentSavings  = currentIncome - currentExpenses;

    const rule503020 = {
      income: currentIncome,
      needs:  { amount: currentNeeds,  pct: currentIncome > 0 ? (currentNeeds  / currentIncome) * 100 : 0, target: 50 },
      wants:  { amount: currentWants,  pct: currentIncome > 0 ? (currentWants  / currentIncome) * 100 : 0, target: 30 },
      savings:{ amount: currentSavings,pct: currentIncome > 0 ? (currentSavings/ currentIncome) * 100 : 0, target: 20 },
    };

    // ── Summary stats ──────────────────────────────────────────────────────
    const totalIncome   = txns.filter(t => t.type === 'credit').reduce((s, t) => s + Number(t.amount), 0);
    const totalExpenses = txns.filter(t => t.type === 'debit' ).reduce((s, t) => s + Number(t.amount), 0);
    const txCount       = txns.length;
    const avgTxAmount   = txCount > 0 ? totalExpenses / txns.filter(t => t.type === 'debit').length : 0;
    const largestTx     = txns.filter(t => t.type === 'debit').sort((a, b) => b.amount - a.amount)[0] ?? null;

    return NextResponse.json({
      summary: {
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        txCount,
        avgTxAmount,
        periodDays: 90,
        largestTransaction: largestTx
          ? { description: largestTx.description, amount: largestTx.amount, date: largestTx.date }
          : null,
      },
      categoryBreakdown,
      monthlyTrend,
      topMerchants,
      weekdaySpending,
      rule503020,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
