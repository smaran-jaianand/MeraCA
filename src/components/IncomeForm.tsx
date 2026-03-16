'use client';

import { useState, useEffect } from 'react';
import { useFinancialStore } from '@/stores/financialStore';
import { IncomeSource } from '@/types';

const incomeTypes: { value: IncomeSource['type']; label: string }[] = [
  { value: 'salary', label: 'Salary' },
  { value: 'business', label: 'Business' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'rental', label: 'Rental' },
  { value: 'dividends', label: 'Dividends' },
  { value: 'other', label: 'Other' },
];

const frequencies: { value: IncomeSource['frequency']; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'annual', label: 'Annual' },
];

const defaultForm = {
  type: 'salary' as IncomeSource['type'],
  description: '',
  amount: '',
  frequency: 'monthly' as IncomeSource['frequency'],
  taxable: true,
};

function toMonthly(amount: number, frequency: IncomeSource['frequency']): number {
  if (frequency === 'monthly') return amount;
  if (frequency === 'quarterly') return amount / 3;
  return amount / 12;
}

export default function IncomeForm() {
  const { data, loadData, addIncome, updateIncome, removeIncome, monthlyIncome } = useFinancialStore();
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.amount || Number(form.amount) <= 0) errs.amount = 'Enter a valid amount';
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});

    const entry: IncomeSource = {
      id: editingId ?? crypto.randomUUID(),
      type: form.type,
      description: form.description.trim(),
      amount: Number(form.amount),
      frequency: form.frequency,
      taxable: form.taxable,
    };

    if (editingId) {
      updateIncome(editingId, entry);
      setEditingId(null);
    } else {
      addIncome(entry);
    }
    setForm(defaultForm);
  };

  const handleEdit = (source: IncomeSource) => {
    setEditingId(source.id);
    setForm({
      type: source.type,
      description: source.description,
      amount: String(source.amount),
      frequency: source.frequency,
      taxable: source.taxable,
    });
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(defaultForm);
    setErrors({});
  };

  const incomeSources = data.incomeSources ?? [];

  return (
    <div className="space-y-8">
      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-5">
          {editingId ? 'Edit Income Source' : 'Add Income Source'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value as IncomeSource['type'] })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {incomeTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {/* Frequency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
              <select
                value={form.frequency}
                onChange={e => setForm({ ...form, frequency: e.target.value as IncomeSource['frequency'] })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {frequencies.map(f => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="e.g., Monthly salary from Acme Corp"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.description ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
                min="0"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.amount ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount}</p>}
            </div>

            {/* Taxable */}
            <div className="flex items-center gap-3 pt-6">
              <input
                type="checkbox"
                id="taxable"
                checked={form.taxable}
                onChange={e => setForm({ ...form, taxable: e.target.checked })}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded"
              />
              <label htmlFor="taxable" className="text-sm font-medium text-gray-700">Taxable income</label>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
            >
              {editingId ? 'Update Income' : 'Add Income'}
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

      {/* Income List */}
      {incomeSources.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Income Sources</h2>
          <div className="space-y-3">
            {incomeSources.map(source => (
              <div
                key={source.id}
                className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${editingId === source.id ? 'border-blue-300 bg-blue-50' : 'border-gray-100 bg-gray-50 hover:bg-gray-100'}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-gray-900 truncate">{source.description}</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 capitalize">
                      {source.type}
                    </span>
                    {source.taxable && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                        Taxable
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm text-gray-600">
                    <span className="font-semibold text-gray-900">₹{source.amount.toLocaleString('en-IN')}</span>
                    <span className="text-gray-400 mx-1">/</span>
                    <span className="capitalize">{source.frequency}</span>
                    {source.frequency !== 'monthly' && (
                      <span className="text-gray-400 ml-2 text-xs">
                        (₹{toMonthly(source.amount, source.frequency).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/mo)
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4 shrink-0">
                  <button
                    onClick={() => handleEdit(source)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => removeIncome(source.id)}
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
            <span className="text-sm font-medium text-gray-600">Total Monthly Income</span>
            <span className="text-xl font-bold text-green-600">₹{monthlyIncome().toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
          </div>
        </div>
      )}

      {incomeSources.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          <div className="text-4xl mb-3">💰</div>
          <p className="text-sm">No income sources added yet. Add your first income source above.</p>
        </div>
      )}
    </div>
  );
}
