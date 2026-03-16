'use client';

import { create } from 'zustand';
import type { SimTransaction } from '@/lib/aa/simulator';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AAAccount {
  id: string;
  bank: string;
  accountNumber: string;
  accountType: string;
  balance: number;
  currency: string;
  ifscCode: string;
  holderName: string;
}

export interface AALoan {
  id: string;
  bank: string;
  loanType: string;
  principal: number;
  outstanding: number;
  emi: number;
  interestRate: number;
  tenureMonths: number;
  startDate: string;
  endDate: string;
}

export interface AAInvestment {
  id: string;
  bank: string;
  investmentType: string;
  name: string;
  investedAmount: number;
  currentValue: number;
  interestRate: number;
  maturityDate: string;
}

export interface AAData {
  bank: string;
  sessionId: string;
  account: AAAccount;
  transactions: SimTransaction[];
  loan: AALoan | null;
  investment: AAInvestment | null;
  fetchedAt: string;
}

interface AAStore {
  data: AAData | null;
  setData: (data: AAData) => void;
  loadFromStorage: () => void;
  clear: () => void;
  // Computed helpers
  netWorth: () => number;
  totalLiabilities: () => number;
  monthlyIncome: () => number;
  monthlyExpenses: () => number;
}

const STORAGE_KEY = 'artha_aa_data';

const currentMonth = () => {
  const d = new Date();
  return { month: d.getMonth(), year: d.getFullYear() };
};

export const useAAStore = create<AAStore>((set, get) => ({
  data: null,

  setData: (data) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
    set({ data });
  },

  loadFromStorage: () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) set({ data: JSON.parse(raw) as AAData });
    } catch {}
  },

  clear: () => {
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY);
    set({ data: null });
  },

  netWorth: () => {
    const { data } = get();
    if (!data) return 0;
    const assets = data.account.balance + (data.investment?.currentValue ?? 0);
    const liabilities = data.loan?.outstanding ?? 0;
    return assets - liabilities;
  },

  totalLiabilities: () => {
    const { data } = get();
    return data?.loan?.outstanding ?? 0;
  },

  monthlyIncome: () => {
    const { data } = get();
    if (!data) return 0;
    const { month, year } = currentMonth();
    return data.transactions
      .filter(t => {
        const d = new Date(t.date);
        return t.type === 'credit' && d.getMonth() === month && d.getFullYear() === year;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  },

  monthlyExpenses: () => {
    const { data } = get();
    if (!data) return 0;
    const { month, year } = currentMonth();
    return data.transactions
      .filter(t => {
        const d = new Date(t.date);
        return t.type === 'debit' && d.getMonth() === month && d.getFullYear() === year;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  },
}));
