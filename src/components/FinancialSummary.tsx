// Component to display financial summary dashboard
'use client';

import React from 'react';
import { FinancialProfile } from '@/types';

interface FinancialSummaryProps {
  profile: FinancialProfile;
}

const FinancialSummary: React.FC<FinancialSummaryProps> = ({ profile }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div className="bg-white border rounded-lg p-6 shadow-sm">
        <h3 className="text-gray-500 text-sm font-medium">Total Assets</h3>
        <p className="text-3xl font-bold text-green-600 mt-2">
          {formatCurrency(profile.totalAssets)}
        </p>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm">
        <h3 className="text-gray-500 text-sm font-medium">Total Liabilities</h3>
        <p className="text-3xl font-bold text-red-600 mt-2">
          {formatCurrency(profile.totalLiabilities)}
        </p>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm">
        <h3 className="text-gray-500 text-sm font-medium">Net Worth</h3>
        <p className="text-3xl font-bold text-blue-600 mt-2">
          {formatCurrency(profile.netWorth)}
        </p>
      </div>
    </div>
  );
};

export default FinancialSummary;