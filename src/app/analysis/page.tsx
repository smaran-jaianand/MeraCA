'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useFinancialStore } from '@/stores/financialStore';
import { WealthAnalysis, IncomeSource, ExpenseItem, InvestmentEntry } from '@/types';

function toMonthlyIncome(amount: number, frequency: IncomeSource['frequency']): number {
  if (frequency === 'monthly') return amount;
  if (frequency === 'quarterly') return amount / 3;
  return amount / 12;
}

function toMonthlyExpense(amount: number, frequency: ExpenseItem['frequency']): number {
  if (frequency === 'monthly') return amount;
  if (frequency === 'quarterly') return amount / 3;
  return amount / 12;
}

const incomeTypeLabels: Record<string, string> = {
  salary: 'Salary', business: 'Business', freelance: 'Freelance',
  rental: 'Rental', dividends: 'Dividends', other: 'Other',
};

const investmentTypeLabels: Record<string, string> = {
  mutual_fund: 'Mutual Fund', stocks: 'Stocks', fd: 'Fixed Deposit',
  ppf: 'PPF', nps: 'NPS', real_estate: 'Real Estate', gold: 'Gold', other: 'Other',
};

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className={`rounded-2xl p-5 ${color}`}>
      <p className="text-xs font-medium opacity-70 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs opacity-60 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AnalysisPage() {
  const { data, loadData, monthlyIncome, monthlyExpenses, monthlySavings, totalInvestmentValue } = useFinancialStore();
  const [wealthAnalysis, setWealthAnalysis] = useState<WealthAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    fetch('/api/wealth-analysis')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch analysis');
        return res.json();
      })
      .then(d => setWealthAnalysis(d))
      .catch(err => setAnalysisError(err.message ?? 'Could not load recommendations'))
      .finally(() => setAnalysisLoading(false));
  }, []);

  const income = monthlyIncome();
  const expenses = monthlyExpenses();
  const savings = monthlySavings();
  const investments = totalInvestmentValue();
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;

  const hasData =
    (data.incomeSources?.length ?? 0) > 0 ||
    (data.expenses?.length ?? 0) > 0 ||
    (data.investments?.length ?? 0) > 0;

  // Needs vs wants
  const needsTotal = (data.expenses ?? []).reduce(
    (s, e) => e.spendingType === 'need' ? s + toMonthlyExpense(e.amount, e.frequency) : s, 0
  );
  const wantsTotal = (data.expenses ?? []).reduce(
    (s, e) => e.spendingType === 'want' ? s + toMonthlyExpense(e.amount, e.frequency) : s, 0
  );

  // 50/30/20 targets
  const target50 = income * 0.5;
  const target30 = income * 0.3;
  const target20 = income * 0.2;

  // Category breakdown
  const byCategory = (data.expenses ?? []).reduce<Record<string, { amount: number; type: 'need' | 'want' }>>((acc, e) => {
    const m = toMonthlyExpense(e.amount, e.frequency);
    if (!acc[e.category]) acc[e.category] = { amount: 0, type: e.spendingType };
    acc[e.category].amount += m;
    return acc;
  }, {});

  if (!hasData) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Financial Analysis</h1>
          <p className="text-gray-500 mt-1 text-sm">A comprehensive view of your financial health.</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="text-5xl mb-4">📊</div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">No data to analyze yet</h2>
          <p className="text-sm text-gray-400 mb-6">Start by entering your income, expenses, and investments to see your financial analysis.</p>
          <Link
            href="/income"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors"
          >
            Get Started with Income
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Financial Analysis</h1>
        <p className="text-gray-500 mt-1 text-sm">A comprehensive view of your financial health.</p>
      </div>

      {/* Summary Stats */}
      <section>
        <h2 className="text-base font-semibold text-gray-700 mb-3">Monthly Summary</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="Monthly Income"
            value={`₹${income.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            color="bg-green-50 text-green-900"
          />
          <StatCard
            label="Monthly Expenses"
            value={`₹${expenses.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            color="bg-red-50 text-red-900"
          />
          <StatCard
            label="Monthly Savings"
            value={`₹${savings.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            sub={`${savingsRate.toFixed(1)}% savings rate`}
            color={savings >= 0 ? 'bg-blue-50 text-blue-900' : 'bg-orange-50 text-orange-900'}
          />
          <StatCard
            label="Total Investments"
            value={`₹${investments.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            color="bg-purple-50 text-purple-900"
          />
        </div>
      </section>

      {/* 50/30/20 Rule Analysis */}
      {(data.expenses?.length ?? 0) > 0 && income > 0 && (
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-1">50/30/20 Rule Analysis</h2>
          <p className="text-xs text-gray-400 mb-4">50% Needs · 30% Wants · 20% Savings</p>
          <div className="space-y-4">
            {/* Needs */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-gray-700">Needs</span>
                <span className={`font-semibold ${needsTotal > target50 ? 'text-red-600' : 'text-green-600'}`}>
                  ₹{needsTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  <span className="text-gray-400 font-normal ml-1">/ target ₹{target50.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-2.5 rounded-full transition-all ${needsTotal > target50 ? 'bg-red-500' : 'bg-blue-500'}`}
                  style={{ width: `${Math.min((needsTotal / income) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {((needsTotal / income) * 100).toFixed(1)}% of income
                {needsTotal > target50 ? ' — over the 50% target' : ' — within target'}
              </p>
            </div>

            {/* Wants */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-gray-700">Wants</span>
                <span className={`font-semibold ${wantsTotal > target30 ? 'text-red-600' : 'text-green-600'}`}>
                  ₹{wantsTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  <span className="text-gray-400 font-normal ml-1">/ target ₹{target30.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-2.5 rounded-full transition-all ${wantsTotal > target30 ? 'bg-red-500' : 'bg-purple-500'}`}
                  style={{ width: `${Math.min((wantsTotal / income) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {((wantsTotal / income) * 100).toFixed(1)}% of income
                {wantsTotal > target30 ? ' — over the 30% target' : ' — within target'}
              </p>
            </div>

            {/* Savings */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-gray-700">Savings</span>
                <span className={`font-semibold ${savings < target20 ? 'text-red-600' : 'text-green-600'}`}>
                  ₹{Math.max(0, savings).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  <span className="text-gray-400 font-normal ml-1">/ target ₹{target20.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-2.5 rounded-full transition-all ${savings < target20 ? 'bg-amber-500' : 'bg-green-500'}`}
                  style={{ width: `${Math.min((Math.max(0, savings) / income) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {savingsRate.toFixed(1)}% savings rate
                {savings < target20 ? ' — below the 20% target' : ' — meeting the 20% target'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Spending Breakdown */}
      {Object.keys(byCategory).length > 0 && (
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Spending Breakdown</h2>
          <div className="space-y-2">
            {Object.entries(byCategory)
              .sort(([, a], [, b]) => b.amount - a.amount)
              .map(([cat, { amount, type }]) => (
                <div key={cat} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800">{cat}</span>
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${type === 'need' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                      {type === 'need' ? 'Need' : 'Want'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-gray-900">₹{amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                    {expenses > 0 && (
                      <span className="text-xs text-gray-400 ml-2">{((amount / expenses) * 100).toFixed(1)}%</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Income Sources */}
      {(data.incomeSources?.length ?? 0) > 0 && (
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Income Sources</h2>
          <div className="space-y-2">
            {(data.incomeSources ?? []).map(src => (
              <div key={src.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <span className="text-sm font-medium text-gray-800">{src.description}</span>
                  <span className="ml-2 text-xs text-gray-400 capitalize">{incomeTypeLabels[src.type] ?? src.type} · {src.frequency}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">₹{src.amount.toLocaleString('en-IN')}</p>
                  {src.frequency !== 'monthly' && (
                    <p className="text-xs text-gray-400">₹{toMonthlyIncome(src.amount, src.frequency).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/mo</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Investments */}
      {(data.investments?.length ?? 0) > 0 && (
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Investment Portfolio</h2>
          <div className="space-y-2">
            {(data.investments ?? []).map((inv: InvestmentEntry) => (
              <div key={inv.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <span className="text-sm font-medium text-gray-800">{inv.name}</span>
                  <span className="ml-2 text-xs text-gray-400">{investmentTypeLabels[inv.type] ?? inv.type}</span>
                  {inv.monthlyContribution > 0 && (
                    <span className="ml-1 text-xs text-gray-400">· SIP: ₹{inv.monthlyContribution.toLocaleString('en-IN')}/mo</span>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">₹{inv.currentValue.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-gray-400">{inv.expectedReturn}% p.a.</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between">
            <span className="text-sm font-medium text-gray-600">Total Portfolio</span>
            <span className="text-base font-bold text-blue-600">₹{investments.toLocaleString('en-IN')}</span>
          </div>
        </section>
      )}

      {/* AA-Based Recommendations */}
      <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-base font-semibold text-gray-800 mb-1">Account Aggregator Recommendations</h2>
        <p className="text-xs text-gray-400 mb-4">AI-powered insights from your linked financial accounts.</p>

        {analysisLoading && (
          <div className="flex items-center gap-3 py-6 justify-center text-gray-400">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">Analyzing your financial profile...</span>
          </div>
        )}

        {analysisError && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-600">
            {analysisError}
          </div>
        )}

        {!analysisLoading && !analysisError && wealthAnalysis && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-amber-50 rounded-xl p-3 text-center">
                <p className="text-xs text-amber-600 font-medium">Idle Cash</p>
                <p className="text-base font-bold text-amber-800 mt-0.5">
                  ₹{(wealthAnalysis.summary?.idleCash ?? 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="bg-red-50 rounded-xl p-3 text-center">
                <p className="text-xs text-red-600 font-medium">High-Interest Debt</p>
                <p className="text-base font-bold text-red-800 mt-0.5">
                  ₹{(wealthAnalysis.summary?.highInterestDebt ?? 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="bg-green-50 rounded-xl p-3 text-center">
                <p className="text-xs text-green-600 font-medium">Opportunities</p>
                <p className="text-base font-bold text-green-800 mt-0.5">
                  {wealthAnalysis.summary?.investmentOpportunities ?? 0}
                </p>
              </div>
            </div>

            {/* Recommendations */}
            {(wealthAnalysis.recommendations?.length ?? 0) > 0 && (
              <div className="space-y-3">
                {wealthAnalysis.recommendations.map(rec => (
                  <div
                    key={rec.id}
                    className={`rounded-xl p-4 border ${rec.priority === 'high' ? 'border-red-100 bg-red-50' : rec.priority === 'medium' ? 'border-amber-100 bg-amber-50' : 'border-green-100 bg-green-50'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-800">{rec.title}</h3>
                        <p className="text-xs text-gray-600 mt-1">{rec.description}</p>
                      </div>
                      <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${rec.priority === 'high' ? 'bg-red-100 text-red-700' : rec.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                        {rec.priority}
                      </span>
                    </div>
                    {rec.potentialSavings != null && rec.potentialSavings > 0 && (
                      <p className="text-xs text-green-700 font-medium mt-2">
                        Potential savings: ₹{rec.potentialSavings.toLocaleString('en-IN')}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 mt-2">{rec.rationale}</p>
                    {rec.actionSteps?.length > 0 && (
                      <ul className="mt-2 space-y-0.5">
                        {rec.actionSteps.map((step, i) => (
                          <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                            <span className="text-blue-400 mt-0.5">•</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
