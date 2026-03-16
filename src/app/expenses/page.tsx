'use client';

import ExpenseForm from '@/components/ExpenseForm';

export default function ExpensesPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Expense Tracking</h1>
        <p className="text-gray-500 mt-1 text-sm">Categorize your spending into needs and wants using the 50/30/20 rule.</p>
      </div>
      <ExpenseForm />
    </div>
  );
}
