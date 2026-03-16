'use client';

import IncomeForm from '@/components/IncomeForm';

export default function IncomePage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Income Sources</h1>
        <p className="text-gray-500 mt-1 text-sm">Track all your income streams to get accurate financial insights.</p>
      </div>
      <IncomeForm />
    </div>
  );
}
