'use client';

import { useState, useEffect } from 'react';
import { useFinancialStore } from '@/stores/financialStore';
import { ExpenseItem } from '@/types';

const categories = [
  'Housing', 'Food', 'Transport', 'Utilities', 'Healthcare',
  'Education', 'Entertainment', 'Clothing', 'Insurance', 'Other',
];

const frequencies: { value: ExpenseItem['frequency']; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'annual', label: 'Annual' },
];

const defaultForm = {
  category: 'Housing',
  description: '',
  amount: '',
  frequency: 'monthly' as ExpenseItem['frequency'],
  spendingType: 'need' as ExpenseItem['spendingType'],
};

function toMonthly(amount: number, frequency: ExpenseItem['frequency']): number {
  if (frequency === 'monthly') return amount;
  if (frequency === 'quarterly') return amount / 3;
  return amount / 12;
}

export default function ExpenseForm() {
  const { data, loadData, addExpenseItem, updateExpenseItem, removeExpenseItem, monthlyExpenses } = useFinancialStore();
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
    if (!form.category.trim()) errs.category = 'Category is required';
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});

    const entry: ExpenseItem = {
      id: editingId ?? crypto.randomUUID(),
      category: form.category.trim(),
      description: form.description.trim(),
      amount: Number(form.amount),
      frequency: form.frequency,
      spendingType: form.spendingType,
    };

    if (editingId) {
      updateExpenseItem(editingId, entry);
      setEditingId(null);
    } else {
      addExpenseItem(entry);
    }
    setForm(defaultForm);
  };

  const handleEdit = (expense: ExpenseItem) => {
    setEditingId(expense.id);
    setForm({
      category: expense.category,
      description: expense.description,
      amount: String(expense.amount),
      frequency: expense.frequency,
      spendingType: expense.spendingType,
    });
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(defaultForm);
    setErrors({});
  };

  const expenses = data.expenses ?? [];
  const totalMonthly = monthlyExpenses();
  const needsTotal = expenses.reduce((sum, e) => e.spendingType === 'need' ? sum + toMonthly(e.amount, e.frequency) : sum, 0);
  const wantsTotal = expenses.reduce((sum, e) => e.spendingType === 'want' ? sum + toMonthly(e.amount, e.frequency) : sum, 0);

  // Group by category
  const byCategory = expenses.reduce<Record<string, number>>((acc, e) => {
    const m = toMonthly(e.amount, e.frequency);
    acc[e.category] = (acc[e.category] ?? 0) + m;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-5">
          {editingId ? 'Edit Expense' : 'Add Expense'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white ${errors.category ? 'border-red-400' : 'border-gray-300'}`}
              >
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
            </div>

            {/* Frequency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
              <select
                value={form.frequency}
                onChange={e => setForm({ ...form, frequency: e.target.value as ExpenseItem['frequency'] })}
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
                placeholder="e.g., Monthly rent"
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

            {/* Spending Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Spending Type</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="spendingType"
                    value="need"
                    checked={form.spendingType === 'need'}
                    onChange={() => setForm({ ...form, spendingType: 'need' })}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700">Need</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="spendingType"
                    value="want"
                    checked={form.spendingType === 'want'}
                    onChange={() => setForm({ ...form, spendingType: 'want' })}
                    className="w-4 h-4 text-purple-600"
                  />
                  <span className="text-sm text-gray-700">Want</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
            >
              {editingId ? 'Update Expense' : 'Add Expense'}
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

      {/* Expense List */}
      {expenses.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Expenses</h2>
          <div className="space-y-3">
            {expenses.map(expense => (
              <div
                key={expense.id}
                className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${editingId === expense.id ? 'border-blue-300 bg-blue-50' : 'border-gray-100 bg-gray-50 hover:bg-gray-100'}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-gray-900 truncate">{expense.description}</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-700">
                      {expense.category}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${expense.spendingType === 'need' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                      {expense.spendingType === 'need' ? 'Need' : 'Want'}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-gray-600">
                    <span className="font-semibold text-gray-900">₹{expense.amount.toLocaleString('en-IN')}</span>
                    <span className="text-gray-400 mx-1">/</span>
                    <span className="capitalize">{expense.frequency}</span>
                    {expense.frequency !== 'monthly' && (
                      <span className="text-gray-400 ml-2 text-xs">
                        (₹{toMonthly(expense.amount, expense.frequency).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/mo)
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4 shrink-0">
                  <button
                    onClick={() => handleEdit(expense)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => removeExpenseItem(expense.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="mt-5 pt-4 border-t border-gray-200 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-600">Total Monthly Expenses</span>
              <span className="text-xl font-bold text-red-600">₹{totalMonthly.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs text-blue-600 font-medium">Needs</p>
                <p className="text-base font-bold text-blue-800 mt-0.5">₹{needsTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                <p className="text-xs text-blue-500 mt-0.5">{totalMonthly > 0 ? ((needsTotal / totalMonthly) * 100).toFixed(1) : 0}% of total</p>
              </div>
              <div className="bg-purple-50 rounded-xl p-3">
                <p className="text-xs text-purple-600 font-medium">Wants</p>
                <p className="text-base font-bold text-purple-800 mt-0.5">₹{wantsTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                <p className="text-xs text-purple-500 mt-0.5">{totalMonthly > 0 ? ((wantsTotal / totalMonthly) * 100).toFixed(1) : 0}% of total</p>
              </div>
            </div>

            {/* Category breakdown */}
            {Object.keys(byCategory).length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">By Category</p>
                <div className="space-y-1.5">
                  {Object.entries(byCategory)
                    .sort(([, a], [, b]) => b - a)
                    .map(([cat, amount]) => (
                      <div key={cat} className="flex justify-between text-sm">
                        <span className="text-gray-600">{cat}</span>
                        <span className="font-medium text-gray-900">₹{amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {expenses.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          <div className="text-4xl mb-3">🧾</div>
          <p className="text-sm">No expenses added yet. Track your first expense above.</p>
        </div>
      )}
    </div>
  );
}
