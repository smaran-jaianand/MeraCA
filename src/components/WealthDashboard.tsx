'use client';

import { useState, useEffect } from 'react';
import { useAAStore } from '@/stores/aaStore';
import type { SimTransaction } from '@/lib/aa/simulator';

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

function healthLabel(score: number) {
  if (score >= 75) return { text: 'Excellent', color: 'text-[#22C55E]' };
  if (score >= 55) return { text: 'Good',      color: 'text-[#2962FF]' };
  return                    { text: 'Needs Work', color: 'text-yellow-400' };
}

const CATEGORY_ICON: Record<string, string> = {
  food:         'restaurant',
  shopping:     'shopping_bag',
  transport:    'directions_car',
  subscription: 'subscriptions',
  income:       'payments',
  utilities:    'bolt',
  health:       'local_hospital',
  entertainment:'movie',
};

function categoryIcon(cat: string) {
  return CATEGORY_ICON[cat] ?? 'receipt_long';
}

function deriveInsights(
  monthlyIncome: number,
  monthlyExpenses: number,
  hasLoan: boolean,
  hasInvestment: boolean,
) {
  const insights: Array<{ priority: 'high' | 'medium' | 'low'; title: string; detail: string }> = [];

  if (monthlyIncome > 0) {
    const sr = ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100;
    if (sr < 10) {
      insights.push({ priority: 'high', title: 'Low savings this month', detail: `Savings rate ${sr.toFixed(1)}% — target 20%+` });
    } else if (sr >= 20) {
      insights.push({ priority: 'low', title: 'Great savings rate!', detail: `You saved ${sr.toFixed(1)}% of income this month` });
    }
  }

  if (!hasInvestment) {
    insights.push({ priority: 'medium', title: 'No investments detected', detail: 'Consider a mutual fund SIP to grow wealth' });
  }

  if (hasLoan) {
    insights.push({ priority: 'medium', title: 'Active loan found', detail: 'Prepay when possible to reduce interest burden' });
  }

  if (insights.length === 0) {
    insights.push({ priority: 'low', title: 'Finances look healthy', detail: 'No immediate issues detected' });
  }

  return insights.slice(0, 3);
}

const priorityStyle = {
  high:   { border: 'border-[#EF4444]', label: 'High Priority', labelColor: 'text-[#EF4444]' },
  medium: { border: 'border-[#2962FF]', label: 'Alert',         labelColor: 'text-[#2962FF]' },
  low:    { border: 'border-[#22C55E]', label: 'Insight',       labelColor: 'text-[#22C55E]' },
};

export default function WealthDashboard() {
  const store = useAAStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    store.loadFromStorage();
    setMounted(true);
  }, []);

  const { data } = store;

  if (!mounted || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="w-8 h-8 border-2 border-[#2962FF] border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 text-sm">Loading your financial data…</p>
      </div>
    );
  }

  const netWorth        = store.netWorth();
  const monthlyIncome   = store.monthlyIncome();
  const monthlyExpenses = store.monthlyExpenses();
  const monthlySavings  = monthlyIncome - monthlyExpenses;
  const savingsRate     = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;
  const healthScore     = Math.min(95, Math.max(20, Math.round(savingsRate * 1.2 + 35)));
  const health          = healthLabel(healthScore);
  const insights        = deriveInsights(monthlyIncome, monthlyExpenses, !!data.loan, !!data.investment);
  const recentTxns: SimTransaction[] = [...data.transactions].slice(0, 8);
  const maxBar = Math.max(monthlyIncome, monthlyExpenses, 1);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Dashboard</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {data.bank} · Last synced {new Date(data.fetchedAt).toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-[#161B22] border border-[#2A2F38] rounded-lg text-sm text-slate-400">
          <span className="material-symbols-outlined text-base text-[#22C55E]">sync</span>
          AA Connected
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Health Score */}
        <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl flex items-center gap-5">
          <div
            className="size-20 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: `radial-gradient(closest-side, #1F2630 79%, transparent 80% 100%), conic-gradient(#2962FF ${healthScore}%, #2A2F38 0)` }}
          >
            <span className="text-lg font-bold text-slate-100">{healthScore}%</span>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-400">Health Score</p>
            <p className={`text-xs font-semibold mt-1 flex items-center gap-1 ${health.color}`}>
              <span className="material-symbols-outlined text-sm">trending_up</span>
              {health.text}
            </p>
          </div>
        </div>

        {/* Net Worth */}
        <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-400">Net Worth</p>
            <span className="material-symbols-outlined text-[#2962FF] text-xl">account_balance</span>
          </div>
          <h3 className="text-2xl font-bold mt-2 text-slate-100">{inr(netWorth)}</h3>
          <p className="text-xs text-slate-500 mt-1">
            {data.bank} · {data.account.accountType}
          </p>
        </div>

        {/* Savings Rate */}
        <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-400">Savings Rate</p>
            <span className="material-symbols-outlined text-[#2962FF] text-xl">savings</span>
          </div>
          <h3 className="text-2xl font-bold mt-2 text-slate-100">{savingsRate.toFixed(1)}%</h3>
          <p className={`text-xs font-medium mt-1 ${savingsRate >= 20 ? 'text-[#22C55E]' : 'text-yellow-400'}`}>
            {savingsRate >= 20 ? '✓ Above 20% target' : '⚠ Below 20% target'}
          </p>
        </div>

        {/* Monthly Cash Flow */}
        <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-400">Monthly Cash Flow</p>
            <span className="material-symbols-outlined text-[#2962FF] text-xl">wallet</span>
          </div>
          <h3 className={`text-2xl font-bold mt-2 ${monthlySavings >= 0 ? 'text-slate-100' : 'text-[#EF4444]'}`}>
            {monthlySavings >= 0 ? '+' : ''}{inr(monthlySavings)}
          </h3>
          <p className="text-xs text-slate-500 mt-1">{inr(monthlyExpenses)} spent this month</p>
        </div>
      </div>

      {/* Charts + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">

          {/* AA Account Summary */}
          <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl">
            <h4 className="font-bold text-slate-100 mb-4">Account Summary</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#1F2630] rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">Savings Balance</p>
                <p className="text-lg font-bold text-slate-100">{inr(data.account.balance)}</p>
                <p className="text-xs text-slate-500 mt-1">{data.account.bank} ···{data.account.accountNumber.slice(-4)}</p>
              </div>
              {data.investment && (
                <div className="bg-[#1F2630] rounded-lg p-4">
                  <p className="text-xs text-slate-500 mb-1">{data.investment.name}</p>
                  <p className="text-lg font-bold text-[#22C55E]">{inr(data.investment.currentValue)}</p>
                  <p className="text-xs text-slate-500 mt-1">{data.investment.interestRate}% p.a.</p>
                </div>
              )}
              {data.loan && (
                <div className="bg-[#1F2630] rounded-lg p-4">
                  <p className="text-xs text-slate-500 mb-1">{data.loan.loanType} Loan</p>
                  <p className="text-lg font-bold text-[#EF4444]">-{inr(data.loan.outstanding)}</p>
                  <p className="text-xs text-slate-500 mt-1">EMI {inr(data.loan.emi)}/mo · {data.loan.interestRate}%</p>
                </div>
              )}
              <div className="bg-[#1F2630] rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">Total Transactions</p>
                <p className="text-lg font-bold text-slate-100">{data.transactions.length}</p>
                <p className="text-xs text-slate-500 mt-1">Last 90 days</p>
              </div>
            </div>
          </div>

          {/* Income vs Expense */}
          <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-bold text-slate-100">Income vs Expense</h4>
              <div className="flex gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-1.5"><div className="size-2 rounded-full bg-[#2962FF]" /> Income</div>
                <div className="flex items-center gap-1.5"><div className="size-2 rounded-full bg-[#2A2F38]" /> Expense</div>
              </div>
            </div>
            <div className="flex items-end justify-around h-36 gap-3">
              {[
                { label: 'Income',   val: monthlyIncome,   color: 'bg-[#2962FF]',    textColor: 'text-slate-300' },
                { label: 'Expenses', val: monthlyExpenses, color: 'bg-[#1F2630] border border-[#2A2F38]', textColor: 'text-slate-300' },
                { label: 'Savings',  val: Math.abs(monthlySavings), color: monthlySavings >= 0 ? 'bg-[#22C55E]/60' : 'bg-[#EF4444]/60', textColor: monthlySavings >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]' },
              ].map(({ label, val, color, textColor }) => (
                <div key={label} className="flex-1 text-center space-y-1">
                  <div className="flex flex-col items-center justify-end h-28">
                    <div className={`w-full rounded-t-sm ${color}`} style={{ height: `${Math.max(4, Math.round((val / maxBar) * 100))}%` }} />
                  </div>
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className={`text-xs font-semibold ${textColor}`}>{inr(val)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-[#161B22] border border-[#2A2F38] p-5 rounded-xl flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[#2962FF] text-xl">auto_awesome</span>
            <h4 className="font-bold text-slate-100">AI Insights</h4>
          </div>
          <div className="space-y-3 flex-1">
            {insights.map((ins, i) => {
              const s = priorityStyle[ins.priority];
              return (
                <div key={i} className={`p-3 bg-[#1F2630] rounded-lg border-l-4 ${s.border}`}>
                  <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${s.labelColor}`}>{s.label}</p>
                  <p className="text-sm text-slate-300">{ins.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{ins.detail}</p>
                </div>
              );
            })}
          </div>

          {/* IFSC / account detail */}
          <div className="mt-4 pt-4 border-t border-[#2A2F38] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Bank</span>
              <span className="text-slate-300 font-medium">{data.account.bank}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">IFSC</span>
              <span className="text-slate-300 font-mono">{data.account.ifscCode}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Account</span>
              <span className="text-slate-300 font-mono">····{data.account.accountNumber.slice(-4)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-[#161B22] border border-[#2A2F38] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#2A2F38] flex items-center justify-between">
          <h4 className="font-bold text-slate-100">Recent Transactions</h4>
          <span className="text-xs text-slate-500">{data.transactions.length} total</span>
        </div>
        {recentTxns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#1F2630]/50 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-[#2A2F38]">
                <tr>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 hidden sm:table-cell">Category</th>
                  <th className="px-5 py-3 hidden md:table-cell">Date</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2F38]">
                {recentTxns.map(txn => (
                  <tr key={txn.id} className="hover:bg-[#1F2630] transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="size-8 bg-[#2962FF]/10 rounded-lg flex items-center justify-center text-[#2962FF] flex-shrink-0">
                          <span className="material-symbols-outlined text-base">{categoryIcon(txn.category)}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-200 truncate">{txn.description}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell text-xs text-slate-400 capitalize">{txn.category}</td>
                    <td className="px-5 py-3 hidden md:table-cell text-xs text-slate-500">{txn.date}</td>
                    <td className="px-5 py-3 text-right text-sm font-bold">
                      <span className={txn.type === 'debit' ? 'text-[#EF4444]' : 'text-[#22C55E]'}>
                        {txn.type === 'debit' ? '-' : '+'}{inr(txn.amount)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-600">receipt_long</span>
            <p className="text-slate-500 text-sm mt-2">No transactions found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
