import { create } from 'zustand';
import { UserFinancialData, IncomeSource, ExpenseItem, InvestmentEntry, FinancialGoal } from '@/types';
import {
  loadUserData, saveUserData,
  addIncomeSource, updateIncomeSource, deleteIncomeSource,
  addExpense, updateExpense, deleteExpense,
  addInvestment, updateInvestment, deleteInvestment,
  addGoal, updateGoal, deleteGoal,
  getMonthlyIncome, getMonthlyExpenses, getTotalInvestmentValue, getMonthlySavings,
} from '@/lib/dataService';

interface FinancialStore {
  data: UserFinancialData;
  // Load
  loadData: () => void;
  // Income
  addIncome: (source: IncomeSource) => void;
  updateIncome: (id: string, source: Partial<IncomeSource>) => void;
  removeIncome: (id: string) => void;
  // Expenses
  addExpenseItem: (expense: ExpenseItem) => void;
  updateExpenseItem: (id: string, expense: Partial<ExpenseItem>) => void;
  removeExpenseItem: (id: string) => void;
  // Investments
  addInvestmentEntry: (investment: InvestmentEntry) => void;
  updateInvestmentEntry: (id: string, investment: Partial<InvestmentEntry>) => void;
  removeInvestmentEntry: (id: string) => void;
  // Goals
  addGoalEntry: (goal: FinancialGoal) => void;
  updateGoalEntry: (id: string, goal: Partial<FinancialGoal>) => void;
  removeGoalEntry: (id: string) => void;
  // Computed
  monthlyIncome: () => number;
  monthlyExpenses: () => number;
  monthlySavings: () => number;
  totalInvestmentValue: () => number;
}

export const useFinancialStore = create<FinancialStore>((set, get) => ({
  data: {
    incomeSources: [],
    expenses: [],
    investments: [],
    goals: [],
    lastUpdated: new Date().toISOString(),
  },

  loadData: () => {
    const data = loadUserData();
    set({ data });
  },

  addIncome: (source) => {
    addIncomeSource(source);
    set({ data: loadUserData() });
  },
  updateIncome: (id, source) => {
    updateIncomeSource(id, source);
    set({ data: loadUserData() });
  },
  removeIncome: (id) => {
    deleteIncomeSource(id);
    set({ data: loadUserData() });
  },

  addExpenseItem: (expense) => {
    addExpense(expense);
    set({ data: loadUserData() });
  },
  updateExpenseItem: (id, expense) => {
    updateExpense(id, expense);
    set({ data: loadUserData() });
  },
  removeExpenseItem: (id) => {
    deleteExpense(id);
    set({ data: loadUserData() });
  },

  addInvestmentEntry: (investment) => {
    addInvestment(investment);
    set({ data: loadUserData() });
  },
  updateInvestmentEntry: (id, investment) => {
    updateInvestment(id, investment);
    set({ data: loadUserData() });
  },
  removeInvestmentEntry: (id) => {
    deleteInvestment(id);
    set({ data: loadUserData() });
  },

  addGoalEntry: (goal) => {
    addGoal(goal);
    set({ data: loadUserData() });
  },
  updateGoalEntry: (id, goal) => {
    updateGoal(id, goal);
    set({ data: loadUserData() });
  },
  removeGoalEntry: (id) => {
    deleteGoal(id);
    set({ data: loadUserData() });
  },

  monthlyIncome: () => getMonthlyIncome(get().data),
  monthlyExpenses: () => getMonthlyExpenses(get().data),
  monthlySavings: () => getMonthlySavings(get().data),
  totalInvestmentValue: () => getTotalInvestmentValue(get().data),
}));
