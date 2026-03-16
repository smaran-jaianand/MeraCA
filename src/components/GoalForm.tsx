'use client';

import { useState, useEffect } from 'react';
import { useFinancialStore } from '@/stores/financialStore';
import { FinancialGoal } from '@/types';

const categories: { value: FinancialGoal['category']; label: string; icon: string }[] = [
  { value: 'retirement', label: 'Retirement', icon: '🏖️' },
  { value: 'home', label: 'Home Purchase', icon: '🏠' },
  { value: 'education', label: 'Education', icon: '🎓' },
  { value: 'emergency_fund', label: 'Emergency Fund', icon: '🛡️' },
  { value: 'vehicle', label: 'Vehicle', icon: '🚗' },
  { value: 'travel', label: 'Travel', icon: '✈️' },
  { value: 'wedding', label: 'Wedding', icon: '💍' },
  { value: 'other', label: 'Other', icon: '🎯' },
];

const priorities: { value: FinancialGoal['priority']; label: string; color: string }[] = [
  { value: 'high', label: 'High', color: 'bg-red-100 text-red-700' },
  { value: 'medium', label: 'Medium', color: 'bg-amber-100 text-amber-700' },
  { value: 'low', label: 'Low', color: 'bg-green-100 text-green-700' },
];

const defaultForm = {
  title: '',
  category: 'other' as FinancialGoal['category'],
  targetAmount: '',
  currentSavings: '',
  targetDate: '',
  priority: 'medium' as FinancialGoal['priority'],
  notes: '',
};

function getCategoryIcon(category: FinancialGoal['category']): string {
  return categories.find(c => c.value === category)?.icon ?? '🎯';
}

function getCategoryLabel(category: FinancialGoal['category']): string {
  return categories.find(c => c.value === category)?.label ?? 'Other';
}

function getPriorityStyle(priority: FinancialGoal['priority']): string {
  return priorities.find(p => p.value === priority)?.color ?? 'bg-gray-100 text-gray-700';
}

export default function GoalForm() {
  const { data, loadData, addGoalEntry, updateGoalEntry, removeGoalEntry } = useFinancialStore();
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'Goal title is required';
    if (!form.targetAmount || Number(form.targetAmount) <= 0) errs.targetAmount = 'Enter a valid target amount';
    if (Number(form.currentSavings) < 0) errs.currentSavings = 'Cannot be negative';
    if (!form.targetDate) errs.targetDate = 'Target date is required';
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});

    const entry: FinancialGoal = {
      id: editingId ?? crypto.randomUUID(),
      title: form.title.trim(),
      category: form.category,
      targetAmount: Number(form.targetAmount),
      currentSavings: Number(form.currentSavings) || 0,
      targetDate: form.targetDate,
      priority: form.priority,
      notes: form.notes.trim() || undefined,
    };

    if (editingId) {
      updateGoalEntry(editingId, entry);
      setEditingId(null);
    } else {
      addGoalEntry(entry);
    }
    setForm(defaultForm);
  };

  const handleEdit = (goal: FinancialGoal) => {
    setEditingId(goal.id);
    setForm({
      title: goal.title,
      category: goal.category,
      targetAmount: String(goal.targetAmount),
      currentSavings: String(goal.currentSavings),
      targetDate: goal.targetDate,
      priority: goal.priority,
      notes: goal.notes ?? '',
    });
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(defaultForm);
    setErrors({});
  };

  const goals = data.goals ?? [];

  return (
    <div className="space-y-8">
      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-5">
          {editingId ? 'Edit Financial Goal' : 'Add Financial Goal'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Title */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Goal Title</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Buy a house in Mumbai"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.title ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value as FinancialGoal['category'] })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {categories.map(c => (
                  <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value as FinancialGoal['priority'] })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {priorities.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Target Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Target Amount (₹)</label>
              <input
                type="number"
                value={form.targetAmount}
                onChange={e => setForm({ ...form, targetAmount: e.target.value })}
                placeholder="0"
                min="0"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.targetAmount ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.targetAmount && <p className="text-red-500 text-xs mt-1">{errors.targetAmount}</p>}
            </div>

            {/* Current Savings */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Savings (₹)</label>
              <input
                type="number"
                value={form.currentSavings}
                onChange={e => setForm({ ...form, currentSavings: e.target.value })}
                placeholder="0"
                min="0"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.currentSavings ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.currentSavings && <p className="text-red-500 text-xs mt-1">{errors.currentSavings}</p>}
            </div>

            {/* Target Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Target Date</label>
              <input
                type="date"
                value={form.targetDate}
                onChange={e => setForm({ ...form, targetDate: e.target.value })}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.targetDate ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.targetDate && <p className="text-red-500 text-xs mt-1">{errors.targetDate}</p>}
            </div>

            {/* Notes */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                rows={2}
                placeholder="Any additional details about this goal..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
            >
              {editingId ? 'Update Goal' : 'Add Goal'}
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

      {/* Goals Grid */}
      {goals.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Your Goals</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map(goal => {
              const progress = goal.targetAmount > 0
                ? Math.min((goal.currentSavings / goal.targetAmount) * 100, 100)
                : 0;
              const remaining = goal.targetAmount - goal.currentSavings;
              const targetDate = new Date(goal.targetDate);
              const today = new Date();
              const monthsLeft = Math.max(0,
                (targetDate.getFullYear() - today.getFullYear()) * 12 +
                (targetDate.getMonth() - today.getMonth())
              );

              return (
                <div
                  key={goal.id}
                  className={`bg-white rounded-2xl shadow-sm border p-5 transition-all ${editingId === goal.id ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-100 hover:border-gray-200'}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{getCategoryIcon(goal.category)}</span>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">{goal.title}</h3>
                        <p className="text-xs text-gray-500">{getCategoryLabel(goal.category)}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getPriorityStyle(goal.priority)}`}>
                      {goal.priority}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Progress</span>
                      <span className="font-medium text-gray-900">{progress.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all ${progress >= 100 ? 'bg-green-500' : progress >= 50 ? 'bg-blue-500' : 'bg-amber-500'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs mt-1">
                      <span className="text-gray-500">₹{goal.currentSavings.toLocaleString('en-IN')}</span>
                      <span className="text-gray-700 font-medium">₹{goal.targetAmount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-gray-500">
                    <div className="flex justify-between">
                      <span>Remaining</span>
                      <span className="font-medium text-gray-700">₹{Math.max(0, remaining).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Target Date</span>
                      <span className="font-medium text-gray-700">{targetDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
                    </div>
                    {monthsLeft > 0 && (
                      <div className="flex justify-between">
                        <span>Time Left</span>
                        <span className="font-medium text-gray-700">{monthsLeft} months</span>
                      </div>
                    )}
                    {monthsLeft > 0 && remaining > 0 && (
                      <div className="flex justify-between">
                        <span>Monthly Needed</span>
                        <span className="font-medium text-blue-600">₹{(remaining / monthsLeft).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                      </div>
                    )}
                  </div>

                  {goal.notes && (
                    <p className="mt-3 text-xs text-gray-400 italic border-t border-gray-100 pt-2">{goal.notes}</p>
                  )}

                  <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => handleEdit(goal)}
                      className="flex-1 text-center text-blue-600 hover:text-blue-800 text-xs font-medium py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => removeGoalEntry(goal.id)}
                      className="flex-1 text-center text-red-500 hover:text-red-700 text-xs font-medium py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {goals.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          <div className="text-4xl mb-3">🎯</div>
          <p className="text-sm">No financial goals added yet. Add your first goal above.</p>
        </div>
      )}
    </div>
  );
}
