'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { useAAStore } from '@/stores/aaStore';

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

// ─── Types from /api/aa/trends ──────────────────────────────────────────────

interface CategoryItem {
  category: string;
  amount: number;
  count: number;
  percentage: number;
  type: 'need' | 'want' | 'other';
}
interface MonthlyItem { month: string; ym: string; income: number; expenses: number; savings: number }
interface MerchantItem { name: string; amount: number }
interface DowItem { day: string; total: number; count: number; avg: number }
interface Rule503020 {
  income: number;
  needs:   { amount: number; pct: number; target: number };
  wants:   { amount: number; pct: number; target: number };
  savings: { amount: number; pct: number; target: number };
}
interface TrendSummary {
  totalIncome: number; totalExpenses: number; netSavings: number;
  txCount: number; avgTxAmount: number; periodDays: number;
  largestTransaction: { description: string; amount: number; date: string } | null;
}
interface TrendsData {
  summary: TrendSummary;
  categoryBreakdown: CategoryItem[];
  monthlyTrend: MonthlyItem[];
  topMerchants: MerchantItem[];
  weekdaySpending: DowItem[];
  rule503020: Rule503020;
}

// ─── Color maps ─────────────────────────────────────────────────────────────

const CATEGORY_COLOR: Record<string, string> = {
  food:          '#F59E0B',
  shopping:      '#8B5CF6',
  transport:     '#3B82F6',
  subscription:  '#EC4899',
  income:        '#22C55E',
  utilities:     '#06B6D4',
  health:        '#EF4444',
  entertainment: '#F97316',
};

const CATEGORY_ICON: Record<string, string> = {
  food:          'restaurant',
  shopping:      'shopping_bag',
  transport:     'directions_car',
  subscription:  'subscriptions',
  income:        'payments',
  utilities:     'bolt',
  health:        'local_hospital',
  entertainment: 'movie',
};

const TYPE_BADGE: Record<string, ReactElement> = {
  need:  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#22C55E]/10 text-[#22C55E] tracking-wide">Need</span>,
  want:  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#8B5CF6]/10 text-[#8B5CF6] tracking-wide">Want</span>,
  other: <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#2A2F38] text-slate-400 tracking-wide">Other</span>,
};

// ─── Skeleton ──────────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return <div className={`bg-[#2A2F38]/60 animate-pulse rounded-lg ${className ?? ''}`} />;
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function TransactionsPage() {
  const { data: aaData, loadFromStorage } = useAAStore();
  const [trends, setTrends]   = useState<TrendsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  // Local transaction filter state
  const [search, setSearch]     = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'debit' | 'credit'>('all');

  useEffect(() => {
    loadFromStorage();
    fetch('/api/aa/trends')
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error);
        setTrends(d);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Filtered transactions from local store
  const allTxns = aaData?.transactions ?? [];
  const filteredTxns = allTxns.filter(t => {
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (catFilter  !== 'all' && t.category !== catFilter)  return false;
    if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const categories = Array.from(new Set(allTxns.map(t => t.category))).sort();

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Transactions & Trends</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          {loading ? 'Loading analysis…' : `Past 90 days · ${trends?.summary.txCount ?? allTxns.length} transactions`}
        </p>
      </div>

      {error && (
        <div className="bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-xl p-4 text-sm text-[#EF4444] flex items-center gap-2">
          <span className="material-symbols-outlined text-base">error</span>
          {error}
        </div>
      )}

      {/* ── Summary stat cards ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24" />)
        ) : trends && [
          { label: 'Total Income',   val: trends.summary.totalIncome,   icon: 'trending_up',   color: 'text-[#22C55E]' },
          { label: 'Total Expenses', val: trends.summary.totalExpenses, icon: 'trending_down',  color: 'text-[#EF4444]' },
          { label: 'Net Savings',    val: trends.summary.netSavings,    icon: 'savings',        color: trends.summary.netSavings >= 0 ? 'text-[#2962FF]' : 'text-[#EF4444]' },
          { label: 'Avg Spend',      val: trends.summary.avgTxAmount,   icon: 'receipt_long',   color: 'text-slate-300' },
        ].map(({ label, val, icon, color }) => (
          <div key={label} className="bg-[#161B22] border border-[#2A2F38] rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-slate-500 font-medium">{label}</p>
              <span className={`material-symbols-outlined text-xl ${color}`}>{icon}</span>
            </div>
            <p className={`text-xl font-bold ${color}`}>{inr(val)}</p>
          </div>
        ))}
      </div>

      {/* ── Main 2-column grid ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT column (2/3) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Category Breakdown */}
          <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl p-5">
            <h3 className="font-bold text-slate-100 mb-4">Spending by Category</h3>
            {loading ? (
              <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-8" />)}</div>
            ) : (
              <div className="space-y-3">
                {(trends?.categoryBreakdown ?? []).map(c => (
                  <div key={c.category} className="flex items-center gap-3">
                    <div
                      className="size-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${CATEGORY_COLOR[c.category] ?? '#64748B'}20` }}
                    >
                      <span
                        className="material-symbols-outlined text-base"
                        style={{ color: CATEGORY_COLOR[c.category] ?? '#64748B' }}
                      >
                        {CATEGORY_ICON[c.category] ?? 'receipt_long'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-300 capitalize font-medium">{c.category}</span>
                          {TYPE_BADGE[c.type]}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500">{c.count} txns</span>
                          <span className="text-sm font-bold text-slate-100">{inr(c.amount)}</span>
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-[#2A2F38] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${c.percentage}%`, backgroundColor: CATEGORY_COLOR[c.category] ?? '#64748B' }}
                        />
                      </div>
                    </div>
                    <span className="text-xs text-slate-500 flex-shrink-0 w-10 text-right">
                      {c.percentage.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Monthly Trend */}
          <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl p-5">
            <h3 className="font-bold text-slate-100 mb-4">Monthly Income vs Expenses</h3>
            {loading ? (
              <Skeleton className="h-48" />
            ) : (() => {
              const data = trends?.monthlyTrend ?? [];
              const maxVal = Math.max(...data.flatMap(d => [d.income, d.expenses]), 1);
              return (
                <div className="space-y-4">
                  <div className="flex items-end gap-4 h-40">
                    {data.map(m => (
                      <div key={m.ym} className="flex-1 flex flex-col items-center gap-1">
                        <div className="flex items-end gap-1 w-full h-32">
                          {[
                            { val: m.income,   color: '#2962FF', label: 'in' },
                            { val: m.expenses, color: '#EF4444', label: 'ex' },
                          ].map(({ val, color, label }) => (
                            <div
                              key={label}
                              className="flex-1 rounded-t-sm transition-all duration-500 self-end"
                              style={{
                                height: `${Math.max(4, Math.round((val / maxVal) * 100))}%`,
                                backgroundColor: color,
                              }}
                              title={inr(val)}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-slate-500 font-medium">{m.month}</span>
                        <span className={`text-[10px] font-bold ${m.savings >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                          {m.savings >= 0 ? '+' : ''}{inr(m.savings)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5"><div className="size-2 rounded-full bg-[#2962FF]" /> Income</div>
                    <div className="flex items-center gap-1.5"><div className="size-2 rounded-full bg-[#EF4444]" /> Expenses</div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Transaction List */}
          <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl overflow-hidden">
            <div className="p-5 border-b border-[#2A2F38]">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-base">search</span>
                  <input
                    type="text"
                    placeholder="Search transactions…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-[#0E1117] border border-[#2A2F38] rounded-lg text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-[#2962FF]"
                  />
                </div>
                <select
                  value={catFilter}
                  onChange={e => setCatFilter(e.target.value)}
                  className="py-2 px-3 bg-[#0E1117] border border-[#2A2F38] rounded-lg text-sm text-slate-300 focus:outline-none focus:border-[#2962FF]"
                >
                  <option value="all">All categories</option>
                  {categories.map(c => (
                    <option key={c} value={c} className="capitalize">{c}</option>
                  ))}
                </select>
                <select
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value as 'all' | 'debit' | 'credit')}
                  className="py-2 px-3 bg-[#0E1117] border border-[#2A2F38] rounded-lg text-sm text-slate-300 focus:outline-none focus:border-[#2962FF]"
                >
                  <option value="all">All types</option>
                  <option value="debit">Debit</option>
                  <option value="credit">Credit</option>
                </select>
              </div>
              <p className="text-xs text-slate-500 mt-2">{filteredTxns.length} transactions</p>
            </div>

            {filteredTxns.length > 0 ? (
              <div className="overflow-y-auto max-h-96">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-[#1F2630] text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-[#2A2F38]">
                    <tr>
                      <th className="px-5 py-3">Description</th>
                      <th className="px-5 py-3 hidden sm:table-cell">Category</th>
                      <th className="px-5 py-3 hidden md:table-cell">Date</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A2F38]">
                    {filteredTxns.map(t => (
                      <tr key={t.id} className="hover:bg-[#1F2630] transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="size-8 rounded-lg flex items-center justify-center flex-shrink-0"
                              style={{ backgroundColor: `${CATEGORY_COLOR[t.category] ?? '#64748B'}20` }}
                            >
                              <span
                                className="material-symbols-outlined text-base"
                                style={{ color: CATEGORY_COLOR[t.category] ?? '#64748B' }}
                              >
                                {CATEGORY_ICON[t.category] ?? 'receipt_long'}
                              </span>
                            </div>
                            <span className="text-sm text-slate-200 truncate max-w-[160px]">{t.description}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 hidden sm:table-cell">
                          <span className="text-xs capitalize text-slate-400">{t.category}</span>
                        </td>
                        <td className="px-5 py-3 hidden md:table-cell text-xs text-slate-500">{t.date}</td>
                        <td className="px-5 py-3 text-right">
                          <span className={`text-sm font-bold ${t.type === 'debit' ? 'text-[#EF4444]' : 'text-[#22C55E]'}`}>
                            {t.type === 'debit' ? '-' : '+'}{inr(t.amount)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-600">search_off</span>
                <p className="text-slate-500 text-sm mt-2">No transactions match your filters.</p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT column (1/3) */}
        <div className="space-y-6">

          {/* 50/30/20 Rule */}
          <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl p-5">
            <h3 className="font-bold text-slate-100 mb-1">50/30/20 Rule</h3>
            <p className="text-xs text-slate-500 mb-4">Current month budget health</p>
            {loading ? (
              <div className="space-y-4">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : trends && (() => {
              const r = trends.rule503020;
              const items = [
                { label: 'Needs',   data: r.needs,   color: '#22C55E', icon: 'check_circle' },
                { label: 'Wants',   data: r.wants,   color: '#8B5CF6', icon: 'shopping_bag' },
                { label: 'Savings', data: r.savings, color: '#2962FF', icon: 'savings'      },
              ];
              return (
                <div className="space-y-4">
                  {items.map(({ label, data, color, icon }) => {
                    const onTarget = label === 'Savings'
                      ? data.pct >= data.target
                      : data.pct <= data.target;
                    return (
                      <div key={label}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-base" style={{ color }}>{icon}</span>
                            <span className="text-sm font-medium text-slate-300">{label}</span>
                            <span className="text-xs text-slate-500">target {data.target}%</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-bold text-slate-100">{data.pct.toFixed(0)}%</span>
                            <span className={`ml-1.5 text-xs font-bold ${onTarget ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                              {onTarget ? '✓' : '↑'}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-2 bg-[#2A2F38] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(data.pct, 100)}%`, backgroundColor: color }}
                          />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{inr(data.amount)}</p>
                      </div>
                    );
                  })}
                  {r.income === 0 && (
                    <p className="text-xs text-slate-500 text-center mt-2">No income recorded this month yet</p>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Top Merchants */}
          <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl p-5">
            <h3 className="font-bold text-slate-100 mb-4">Top Merchants</h3>
            {loading ? (
              <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-8" />)}</div>
            ) : (
              <div className="space-y-2">
                {(trends?.topMerchants ?? []).slice(0, 8).map((m, i) => (
                  <div key={m.name} className="flex items-center gap-3 py-1.5">
                    <span className="text-xs font-bold text-slate-500 w-5 flex-shrink-0">#{i + 1}</span>
                    <span className="flex-1 text-sm text-slate-300 truncate">{m.name}</span>
                    <span className="text-sm font-bold text-slate-100 flex-shrink-0">{inr(m.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Day-of-week heatmap */}
          <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl p-5">
            <h3 className="font-bold text-slate-100 mb-4">Spending by Day</h3>
            {loading ? (
              <Skeleton className="h-32" />
            ) : (() => {
              const dow = trends?.weekdaySpending ?? [];
              const max = Math.max(...dow.map(d => d.total), 1);
              return (
                <div className="flex items-end gap-2 h-24">
                  {dow.map(d => (
                    <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                      <div className="flex-1 w-full flex items-end">
                        <div
                          className="w-full rounded-t-sm bg-[#2962FF] transition-all duration-500"
                          style={{ height: `${Math.max(4, Math.round((d.total / max) * 100))}%`, opacity: d.total > 0 ? 1 : 0.2 }}
                          title={`${d.day}: ${inr(d.total)}`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500">{d.day}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

        </div>
      </div>
    </div>
  );
}
