'use client';

import { useEffect, useState } from 'react';
import { useFinancialStore } from '@/stores/financialStore';
import { GoalStrategy, AllocationItem } from '@/types';
import GoalForm from '@/components/GoalForm';

const feasibilityConfig: Record<
  GoalStrategy['feasibility'],
  { label: string; color: string; bg: string; border: string }
> = {
  on_track: { label: 'On Track', color: 'text-green-700', bg: 'bg-green-100', border: 'border-green-200' },
  achievable: { label: 'Achievable', color: 'text-blue-700', bg: 'bg-blue-100', border: 'border-blue-200' },
  stretch: { label: 'Stretch Goal', color: 'text-amber-700', bg: 'bg-amber-100', border: 'border-amber-200' },
  difficult: { label: 'Difficult', color: 'text-red-700', bg: 'bg-red-100', border: 'border-red-200' },
};

function AllocationBar({ items }: { items: AllocationItem[] }) {
  const colors = [
    'bg-blue-500', 'bg-green-500', 'bg-amber-500', 'bg-purple-500',
    'bg-pink-500', 'bg-teal-500', 'bg-orange-500', 'bg-indigo-500',
  ];
  return (
    <div>
      <div className="flex rounded-full overflow-hidden h-2.5 w-full">
        {items.map((item, i) => (
          <div
            key={item.instrument}
            className={colors[i % colors.length]}
            style={{ width: `${item.percentage}%` }}
            title={`${item.instrument}: ${item.percentage}%`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
        {items.map((item, i) => (
          <div key={item.instrument} className="flex items-center gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${colors[i % colors.length]}`} />
            <span className="text-xs text-gray-600">
              {item.instrument} <span className="font-medium text-gray-800">{item.percentage}%</span>
              <span className="text-gray-400 ml-1">({item.expectedReturn}% p.a.)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GoalsPage() {
  const { data, loadData } = useFinancialStore();
  const [strategies, setStrategies] = useState<GoalStrategy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const goals = data.goals ?? [];
    if (goals.length === 0) { setStrategies([]); return; }

    setLoading(true);
    setError(null);

    fetch('/api/goal-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userData: data }),
    })
      .then(res => {
        if (!res.ok) return res.json().then(d => { throw new Error(d.error ?? 'Analysis failed'); });
        return res.json();
      })
      .then(d => setStrategies(d.strategies ?? (d.strategy ? [d.strategy] : [])))
      .catch(err => setError(err.message ?? 'Could not load goal analysis'))
      .finally(() => setLoading(false));
  }, [data.goals]);

  const goals = data.goals ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Goals</h1>
        <p className="text-gray-500 mt-1 text-sm">Set your financial milestones and get AI-powered strategies to reach them.</p>
      </div>

      {/* Goal form + cards */}
      <GoalForm />

      {/* AI Strategies */}
      {goals.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">AI Investment Strategies</h2>

          {loading && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center">
              <div className="flex items-center justify-center gap-3 text-gray-500">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm font-medium">Generating personalised strategies...</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">Analysing your profile and optimising allocations</p>
            </div>
          )}

          {error && !loading && (
            <div className="bg-red-50 border border-red-100 rounded-2xl p-5">
              <p className="text-sm text-red-600 font-medium">Failed to load strategies</p>
              <p className="text-xs text-red-500 mt-1">{error}</p>
            </div>
          )}

          {!loading && !error && strategies.length > 0 && (
            <div className="space-y-6">
              {strategies.map(strategy => {
                const feasibility = feasibilityConfig[strategy.feasibility] ?? feasibilityConfig.achievable;
                const progressPct = strategy.targetAmount > 0
                  ? Math.min((strategy.currentSavings / strategy.targetAmount) * 100, 100)
                  : 0;
                const yearsLeft = Math.floor(strategy.monthsRemaining / 12);
                const monthsRemainder = strategy.monthsRemaining % 12;

                return (
                  <div
                    key={strategy.goalId}
                    className={`bg-white rounded-2xl shadow-sm border ${feasibility.border} p-6`}
                  >
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <h3 className="text-base font-semibold text-gray-900">{strategy.goalTitle}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Target: ₹{strategy.targetAmount.toLocaleString('en-IN')}
                          {strategy.monthsRemaining > 0 && (
                            <span className="ml-2">
                              · {yearsLeft > 0 ? `${yearsLeft}y ` : ''}{monthsRemainder > 0 ? `${monthsRemainder}m` : ''} remaining
                            </span>
                          )}
                        </p>
                      </div>
                      <span className={`shrink-0 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${feasibility.bg} ${feasibility.color}`}>
                        {feasibility.label}
                      </span>
                    </div>

                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Current Progress</span>
                        <span className="font-medium text-gray-700">{progressPct.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all ${progressPct >= 100 ? 'bg-green-500' : progressPct >= 50 ? 'bg-blue-500' : 'bg-amber-500'}`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs mt-1">
                        <span className="text-gray-400">₹{strategy.currentSavings.toLocaleString('en-IN')} saved</span>
                        <span className="text-gray-600 font-medium">₹{strategy.targetAmount.toLocaleString('en-IN')} goal</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500">Monthly Saving Required</p>
                        <p className="text-base font-bold text-blue-600 mt-0.5">
                          ₹{strategy.requiredMonthlySaving.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500">Projected Value</p>
                        <p className="text-base font-bold text-green-600 mt-0.5">
                          ₹{strategy.projectedValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3 col-span-2 sm:col-span-1">
                        <p className="text-xs text-gray-500">Time Horizon</p>
                        <p className="text-base font-bold text-gray-800 mt-0.5">
                          {strategy.monthsRemaining > 0
                            ? `${yearsLeft > 0 ? `${yearsLeft}y ` : ''}${monthsRemainder > 0 ? `${monthsRemainder}m` : ''}`
                            : 'Overdue'}
                        </p>
                      </div>
                    </div>

                    {strategy.recommendedAllocation?.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">Recommended Allocation</p>
                        <AllocationBar items={strategy.recommendedAllocation} />
                        <div className="mt-3 space-y-1.5">
                          {strategy.recommendedAllocation.map(item => (
                            <div key={item.instrument} className="text-xs text-gray-500 flex gap-1">
                              <span className="font-medium text-gray-700">{item.instrument}:</span>
                              <span>{item.reason}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {strategy.rationale && (
                      <div className="mb-4 bg-blue-50 rounded-xl p-3">
                        <p className="text-xs font-medium text-blue-700 mb-1">Analysis</p>
                        <p className="text-xs text-gray-600 leading-relaxed">{strategy.rationale}</p>
                      </div>
                    )}

                    {strategy.actionSteps?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">Action Steps</p>
                        <ol className="space-y-1.5">
                          {strategy.actionSteps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                              <span className="shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center text-xs">
                                {i + 1}
                              </span>
                              <span className="mt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
