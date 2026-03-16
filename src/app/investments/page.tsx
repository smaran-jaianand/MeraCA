'use client';

import InvestmentForm from '@/components/InvestmentForm';

export default function InvestmentsPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Investment Portfolio</h1>
        <p className="text-gray-500 mt-1 text-sm">Track your mutual funds, stocks, FDs, and other investments to monitor your wealth growth.</p>
      </div>
      <InvestmentForm />
    </div>
  );
}
