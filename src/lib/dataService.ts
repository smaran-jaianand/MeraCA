import { UserFinancialData, IncomeSource, ExpenseItem, InvestmentEntry, FinancialGoal } from '@/types';

const BASE_KEY = 'wealth_planner_data';
let _userId: string | null = null;

export function setStorageUser(userId: string | null) {
  _userId = userId;
}

function storageKey(): string {
  return _userId ? `${BASE_KEY}_${_userId}` : BASE_KEY;
}

function defaultData(): UserFinancialData {
  return {
    incomeSources: [],
    expenses: [],
    investments: [],
    goals: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function loadUserData(): UserFinancialData {
  if (typeof window === 'undefined') return defaultData();
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return defaultData();
    return JSON.parse(raw) as UserFinancialData;
  } catch {
    return defaultData();
  }
}

export function saveUserData(data: UserFinancialData): void {
  if (typeof window === 'undefined') return;
  const updated = { ...data, lastUpdated: new Date().toISOString() };
  localStorage.setItem(storageKey(), JSON.stringify(updated));
}

export function clearUserData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(storageKey());
}

export function exportUserData(): string {
  const data = loadUserData();
  return JSON.stringify(data, null, 2);
}

export function importUserData(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString) as UserFinancialData;
    saveUserData(data);
    return true;
  } catch {
    return false;
  }
}

// Income operations
export function addIncomeSource(source: IncomeSource): void {
  const data = loadUserData();
  data.incomeSources.push(source);
  saveUserData(data);
}

export function updateIncomeSource(id: string, source: Partial<IncomeSource>): void {
  const data = loadUserData();
  data.incomeSources = data.incomeSources.map(s => s.id === id ? { ...s, ...source } : s);
  saveUserData(data);
}

export function deleteIncomeSource(id: string): void {
  const data = loadUserData();
  data.incomeSources = data.incomeSources.filter(s => s.id !== id);
  saveUserData(data);
}

// Expense operations
export function addExpense(expense: ExpenseItem): void {
  const data = loadUserData();
  data.expenses.push(expense);
  saveUserData(data);
}

export function updateExpense(id: string, expense: Partial<ExpenseItem>): void {
  const data = loadUserData();
  data.expenses = data.expenses.map(e => e.id === id ? { ...e, ...expense } : e);
  saveUserData(data);
}

export function deleteExpense(id: string): void {
  const data = loadUserData();
  data.expenses = data.expenses.filter(e => e.id !== id);
  saveUserData(data);
}

// Investment operations
export function addInvestment(investment: InvestmentEntry): void {
  const data = loadUserData();
  data.investments.push(investment);
  saveUserData(data);
}

export function updateInvestment(id: string, investment: Partial<InvestmentEntry>): void {
  const data = loadUserData();
  data.investments = data.investments.map(i => i.id === id ? { ...i, ...investment } : i);
  saveUserData(data);
}

export function deleteInvestment(id: string): void {
  const data = loadUserData();
  data.investments = data.investments.filter(i => i.id !== id);
  saveUserData(data);
}

// Goal operations
export function addGoal(goal: FinancialGoal): void {
  const data = loadUserData();
  data.goals.push(goal);
  saveUserData(data);
}

export function updateGoal(id: string, goal: Partial<FinancialGoal>): void {
  const data = loadUserData();
  data.goals = data.goals.map(g => g.id === id ? { ...g, ...goal } : g);
  saveUserData(data);
}

export function deleteGoal(id: string): void {
  const data = loadUserData();
  data.goals = data.goals.filter(g => g.id !== id);
  saveUserData(data);
}

// Computed helpers
export function getMonthlyIncome(data: UserFinancialData): number {
  return data.incomeSources.reduce((sum, s) => {
    if (s.frequency === 'monthly') return sum + s.amount;
    if (s.frequency === 'quarterly') return sum + s.amount / 3;
    return sum + s.amount / 12;
  }, 0);
}

export function getMonthlyExpenses(data: UserFinancialData): number {
  return data.expenses.reduce((sum, e) => {
    if (e.frequency === 'monthly') return sum + e.amount;
    if (e.frequency === 'quarterly') return sum + e.amount / 3;
    return sum + e.amount / 12;
  }, 0);
}

export function getTotalInvestmentValue(data: UserFinancialData): number {
  return data.investments.reduce((sum, i) => sum + i.currentValue, 0);
}

export function getMonthlySavings(data: UserFinancialData): number {
  return getMonthlyIncome(data) - getMonthlyExpenses(data);
}
