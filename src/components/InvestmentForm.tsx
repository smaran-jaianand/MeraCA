'use client';

import { useState, useEffect } from 'react';
import { useFinancialStore } from '@/stores/financialStore';
import { InvestmentEntry } from '@/types';

const investmentTypes: { value: InvestmentEntry['type']; label: string }[] = [
  { value: 'mutual_fund', label: 'Mutual Fund' },
  { value: 'stocks', label: 'Stocks' },
  { value: 'fd', label: 'Fixed Deposit (FD)' },
  { value: 'ppf', label: 'PPF' },
  { value: 'nps', label: 'NPS' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'gold', label: 'Gold' },
  { value: 'other', label: 'Other' },
];

const defaultForm = {
  type: 'mutual_fund' as InvestmentEntry['type'],
  name: '',
  currentValue: '',
  monthlyContribution: '',
  expectedReturn: '',
  startDate: '',
};

export default function InvestmentForm() {
  const { data, loadData, addInvestmentEntry, updateInvestmentEntry, removeInvestmentEntry, totalInvestmentValue } = useFinancialStore();
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.currentValue || Number(form.currentValue) < 0) errs.currentValue = 'Enter a valid current value';
    if (!form.expectedReturn || Number(form.expectedReturn) < 0) errs.expectedReturn = 'Enter expected return (%)';
    if (!form.startDate) errs.startDate = 'Start date is required';
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});

    const entry: InvestmentEntry = {
      id: editingId ?? crypto.randomUUID(),
      type: form.type,
      name: form.name.trim(),
      currentValue: Number(form.currentValue),
      monthlyContribution: Number(form.monthlyContribution) || 0,
      expectedReturn: Number(form.expectedReturn),
      startDate: form.startDate,
    };

    if (editingId) {
      updateInvestmentEntry(editingId, entry);
      setEditingId(null);
    } else {
      addInvestmentEntry(entry);
    }
    setForm(defaultForm);
  };

  const handleEdit = (inv: InvestmentEntry) => {
    setEditingId(inv.id);
    setForm({
      type: inv.type,
      name: inv.name,
      currentValue: String(inv.currentValue),
      monthlyContribution: String(inv.monthlyContribution),
      expectedReturn: String(inv.expectedReturn),
      startDate: inv.startDate,
    });
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(defaultForm);
    setErrors({});
  };

  const investments = data.investments ?? [];

  const typeLabel = (type: InvestmentEntry['type']) =>
    investmentTypes.find(t => t.value === type)?.label ?? type;

  const typeColorMap: Record<string, string> = {
    mutual_fund: 'bg-blue-100 text-blue-700',
    stocks: 'bg-green-100 text-green-700',
    fd: 'bg-amber-100 text-amber-700',
    ppf: 'bg-teal-100 text-teal-700',
    nps: 'bg-indigo-100 text-indigo-700',
    real_estate: 'bg-orange-100 text-orange-700',
    gold: 'bg-yellow-100 text-yellow-700',
    other: 'bg-gray-100 text-gray-700',
  };

  return (
    <div className="space-y-8">
      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-5">
          {editingId ? 'Edit Investment' : 'Add Investment'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Investment Type</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value as InvestmentEntry['type'] })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {investmentTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Investment Name</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., HDFC Top 100 Fund"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.name ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
            </div>

            {/* Current Value */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Value (₹)</label>
              <input
                type="number"
                value={form.currentValue}
                onChange={e => setForm({ ...form, currentValue: e.target.value })}
                placeholder="0"
                min="0"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.currentValue ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.currentValue && <p className="text-red-500 text-xs mt-1">{errors.currentValue}</p>}
            </div>

            {/* Monthly Contribution */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Contribution (₹)</label>
              <input
                type="number"
                value={form.monthlyContribution}
                onChange={e => setForm({ ...form, monthlyContribution: e.target.value })}
                placeholder="0"
                min="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Expected Return */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Annual Return (%)</label>
              <input
                type="number"
                value={form.expectedReturn}
                onChange={e => setForm({ ...form, expectedReturn: e.target.value })}
                placeholder="e.g., 12"
                min="0"
                max="100"
                step="0.1"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.expectedReturn ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.expectedReturn && <p className="text-red-500 text-xs mt-1">{errors.expectedReturn}</p>}
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={e => setForm({ ...form, startDate: e.target.value })}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.startDate ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
            >
              {editingId ? 'Update Investment' : 'Add Investment'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-5 py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Investment List */}
      {investments.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Your Investments</h2>
          <div className="space-y-3">
            {investments.map(inv => (
              <div
                key={inv.id}
                className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${editingId === inv.id ? 'border-blue-300 bg-blue-50' : 'border-gray-100 bg-gray-50 hover:bg-gray-100'}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-gray-900 truncate">{inv.name}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${typeColorMap[inv.type] ?? 'bg-gray-100 text-gray-700'}`}>
                      {typeLabel(inv.type)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-gray-600">
                    <span>Value: <span className="font-semibold text-gray-900">₹{inv.currentValue.toLocaleString('en-IN')}</span></span>
                    {inv.monthlyContribution > 0 && (
                      <span>SIP: <span className="font-medium text-gray-700">₹{inv.monthlyContribution.toLocaleString('en-IN')}/mo</span></span>
                    )}
                    <span>Returns: <span className="font-medium text-gray-700">{inv.expectedReturn}% p.a.</span></span>
                    <span className="text-gray-400">Since {new Date(inv.startDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4 shrink-0">
                  <button
                    onClick={() => handleEdit(inv)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => removeInvestmentEntry(inv.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="mt-5 pt-4 border-t border-gray-200 flex justify-between items-center">
            <span className="text-sm font-medium text-gray-600">Total Portfolio Value</span>
            <span className="text-xl font-bold text-blue-600">₹{totalInvestmentValue().toLocaleString('en-IN')}</span>
          </div>
        </div>
      )}

      {investments.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          <div className="text-4xl mb-3">📈</div>
          <p className="text-sm">No investments added yet. Add your first investment above.</p>
        </div>
      )}
    </div>
  );
}
