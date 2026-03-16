// Types for Account Aggregator financial data
export interface Account {
  id: string;
  name: string;
  type: 'bank' | 'credit_card' | 'investment' | 'loan';
  balance: number;
  currency: string;
  institution: string;
  lastUpdated: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  type: 'debit' | 'credit';
  spendingType?: 'need' | 'want';
}

export interface FinancialProfile {
  accounts: Account[];
  transactions: Transaction[];
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}

// Types for financial recommendations
export interface Recommendation {
  id: string;
  type: 'idle_cash_utilization' | 'debt_optimization' | 'investment_opportunity';
  title: string;
  description: string;
  potentialSavings?: number;
  priority: 'high' | 'medium' | 'low';
  rationale: string;
  actionSteps: string[];
}

export interface WealthAnalysis {
  profile: FinancialProfile;
  recommendations: Recommendation[];
  summary: {
    idleCash: number;
    highInterestDebt: number;
    investmentOpportunities: number;
  };
}

// User input types
export interface IncomeSource {
  id: string;
  type: 'salary' | 'business' | 'freelance' | 'rental' | 'dividends' | 'other';
  description: string;
  amount: number;
  frequency: 'monthly' | 'quarterly' | 'annual';
  taxable: boolean;
}

export interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  frequency: 'monthly' | 'quarterly' | 'annual';
  spendingType: 'need' | 'want';
}

export interface InvestmentEntry {
  id: string;
  type: 'mutual_fund' | 'stocks' | 'fd' | 'ppf' | 'nps' | 'real_estate' | 'gold' | 'other';
  name: string;
  currentValue: number;
  monthlyContribution: number;
  expectedReturn: number;
  startDate: string;
}

export interface FinancialGoal {
  id: string;
  title: string;
  category: 'retirement' | 'home' | 'education' | 'emergency_fund' | 'vehicle' | 'travel' | 'wedding' | 'other';
  targetAmount: number;
  currentSavings: number;
  targetDate: string;
  priority: 'high' | 'medium' | 'low';
  notes?: string;
}

export interface UserFinancialData {
  incomeSources: IncomeSource[];
  expenses: ExpenseItem[];
  investments: InvestmentEntry[];
  goals: FinancialGoal[];
  lastUpdated: string;
}

// Goal planning types
export interface GoalStrategy {
  goalId: string;
  goalTitle: string;
  targetAmount: number;
  currentSavings: number;
  monthsRemaining: number;
  requiredMonthlySaving: number;
  recommendedAllocation: AllocationItem[];
  projectedValue: number;
  feasibility: 'on_track' | 'achievable' | 'stretch' | 'difficult';
  rationale: string;
  actionSteps: string[];
}

export interface AllocationItem {
  instrument: string;
  percentage: number;
  expectedReturn: number;
  reason: string;
}

export interface TrendData {
  period: string;
  totalIncome: number;
  totalExpenses: number;
  needsTotal: number;
  wantsTotal: number;
  savings: number;
  savingsRate: number;
}

export interface SpendingBreakdown {
  category: string;
  amount: number;
  percentage: number;
  spendingType: 'need' | 'want';
}
