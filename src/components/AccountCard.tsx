// Component to display account summary cards
'use client';

import React from 'react';
import { Account } from '@/types';

interface AccountCardProps {
  account: Account;
}

const AccountCard: React.FC<AccountCardProps> = ({ account }) => {
  const getAccountColor = () => {
    switch (account.type) {
      case 'bank':
        return 'bg-blue-100 text-blue-800';
      case 'credit_card':
        return 'bg-red-100 text-red-800';
      case 'loan':
        return 'bg-orange-100 text-orange-800';
      case 'investment':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  return (
    <div className="border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold text-lg">{account.name}</h3>
          <p className="text-gray-600 text-sm">{account.institution}</p>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccountColor()}`}>
          {account.type.replace('_', ' ')}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-2xl font-bold">
          {formatCurrency(account.balance)}
        </p>
        <p className="text-gray-500 text-sm mt-1">
          Last updated: {account.lastUpdated}
        </p>
      </div>
    </div>
  );
};

export default AccountCard;