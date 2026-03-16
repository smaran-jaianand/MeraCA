import { FinancialGoal, GoalStrategy, AllocationItem, UserFinancialData } from '@/types';
import { getMonthlyIncome, getMonthlyExpenses } from './dataService';
import { generateFinancialInsights } from '@/lib/aiService';

const MONTHS_IN_YEAR = 12;

function monthsUntil(targetDate: string): number {
  const now = new Date();
  const target = new Date(targetDate);
  const diff = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(1, diff);
}

function getAllocationForGoal(goal: FinancialGoal, monthsRemaining: number): AllocationItem[] {
  // Short-term < 3 years: conservative
  if (monthsRemaining < 36) {
    return [
      { instrument: 'Liquid Mutual Funds', percentage: 40, expectedReturn: 6.5, reason: 'High liquidity with better returns than savings accounts' },
      { instrument: 'Fixed Deposits', percentage: 35, expectedReturn: 7.0, reason: 'Capital protection with guaranteed returns' },
      { instrument: 'Debt Mutual Funds', percentage: 25, expectedReturn: 7.5, reason: 'Slightly higher returns with modest risk' },
    ];
  }
  // Medium-term 3–7 years: balanced
  if (monthsRemaining < 84) {
    return [
      { instrument: 'Balanced/Hybrid Funds', percentage: 40, expectedReturn: 10.0, reason: 'Mix of equity and debt for balanced growth' },
      { instrument: 'Large-Cap Equity Funds', percentage: 30, expectedReturn: 12.0, reason: 'Stable equity exposure for medium-term growth' },
      { instrument: 'Debt Funds', percentage: 20, expectedReturn: 7.5, reason: 'Reduces portfolio volatility' },
      { instrument: 'PPF/NPS', percentage: 10, expectedReturn: 8.0, reason: 'Tax-efficient long-term savings' },
    ];
  }
  // Long-term > 7 years: aggressive equity
  return [
    { instrument: 'Equity Index Funds (Nifty 50)', percentage: 40, expectedReturn: 13.0, reason: 'Broad market exposure for long-term wealth creation' },
    { instrument: 'Mid/Small Cap Funds', percentage: 25, expectedReturn: 15.0, reason: 'Higher growth potential over long horizons' },
    { instrument: 'International Funds', percentage: 15, expectedReturn: 12.0, reason: 'Geographic diversification' },
    { instrument: 'PPF/NPS', percentage: 20, expectedReturn: 8.5, reason: 'Tax-efficient, guaranteed component for stability' },
  ];
}

function getWeightedReturn(allocation: AllocationItem[]): number {
  return allocation.reduce((sum, a) => sum + (a.percentage / 100) * a.expectedReturn, 0);
}

function projectFutureValue(currentSavings: number, monthlyContribution: number, annualReturn: number, months: number): number {
  const r = annualReturn / 100 / MONTHS_IN_YEAR;
  const futureOfCurrent = currentSavings * Math.pow(1 + r, months);
  const futureOfContributions = monthlyContribution * ((Math.pow(1 + r, months) - 1) / r);
  return futureOfCurrent + futureOfContributions;
}

function getFeasibility(projected: number, target: number): GoalStrategy['feasibility'] {
  const ratio = projected / target;
  if (ratio >= 1.05) return 'on_track';
  if (ratio >= 0.9) return 'achievable';
  if (ratio >= 0.7) return 'stretch';
  return 'difficult';
}

function getActionSteps(goal: FinancialGoal, strategy: Omit<GoalStrategy, 'actionSteps' | 'rationale'>): string[] {
  const steps: string[] = [];
  const amountNeeded = goal.targetAmount - goal.currentSavings;

  steps.push(`Start a SIP of ₹${Math.ceil(strategy.requiredMonthlySaving).toLocaleString()} per month`);

  if (strategy.feasibility === 'difficult') {
    steps.push(`Consider extending your target date or increasing your savings rate`);
    steps.push(`Look for ways to reduce monthly expenses to free up more savings`);
  }

  if (strategy.monthsRemaining < 36) {
    steps.push(`Avoid volatile investments — stick to debt funds and FDs`);
  } else {
    steps.push(`Start with equity funds and gradually shift to debt as target date approaches`);
  }

  steps.push(`Set up auto-debit for SIP on salary credit date`);
  steps.push(`Review portfolio progress every 6 months`);

  if (amountNeeded > 500000) {
    steps.push(`Explore tax-saving instruments (ELSS, PPF) to increase net savings`);
  }

  return steps;
}

/**
 * Generate AI-enhanced action steps for a goal (async version for AI integration)
 */
async function getActionStepsWithAI(goal: FinancialGoal, strategy: Omit<GoalStrategy, 'actionSteps' | 'rationale'>): Promise<string[]> {
  const steps: string[] = [];
  const amountNeeded = goal.targetAmount - goal.currentSavings;

  steps.push(`Start a SIP of ₹${Math.ceil(strategy.requiredMonthlySaving).toLocaleString()} per month`);

  // Try to use AI for personalized strategy steps
  const aiSuggestion = await generateFinancialInsights(
    `Goal: ${goal.title} (₹${goal.targetAmount.toLocaleString()}), Timeline: ${strategy.monthsRemaining} months, Feasibility: ${strategy.feasibility}. Amount needed: ₹${amountNeeded.toLocaleString()}.`,
    'strategy'
  );

  if (aiSuggestion) {
    steps.push(aiSuggestion);
  }

  if (strategy.feasibility === 'difficult') {
    steps.push(`Consider extending your target date or increasing your savings rate`);
    steps.push(`Look for ways to reduce monthly expenses to free up more savings`);
  }

  if (strategy.monthsRemaining < 36) {
    steps.push(`Avoid volatile investments — stick to debt funds and FDs`);
  } else {
    steps.push(`Start with equity funds and gradually shift to debt as target date approaches`);
  }

  steps.push(`Set up auto-debit for SIP on salary credit date`);
  steps.push(`Review portfolio progress every 6 months`);

  if (amountNeeded > 500000) {
    steps.push(`Explore tax-saving instruments (ELSS, PPF) to increase net savings`);
  }

  return steps;
}

export async function planGoal(goal: FinancialGoal, userData: UserFinancialData): Promise<GoalStrategy> {
  const monthsRemaining = monthsUntil(goal.targetDate);
  const allocation = getAllocationForGoal(goal, monthsRemaining);
  const weightedReturn = getWeightedReturn(allocation);

  const monthlySurplus = getMonthlyIncome(userData) - getMonthlyExpenses(userData);
  const amountNeeded = Math.max(0, goal.targetAmount - goal.currentSavings);

  // Required monthly contribution using future value formula
  const r = weightedReturn / 100 / MONTHS_IN_YEAR;
  const fvFactor = (Math.pow(1 + r, monthsRemaining) - 1) / r;
  const requiredMonthlySaving = fvFactor > 0
    ? (amountNeeded - goal.currentSavings * Math.pow(1 + r, monthsRemaining)) / fvFactor
    : amountNeeded / monthsRemaining;

  const actualMonthly = Math.min(Math.max(requiredMonthlySaving, 0), monthlySurplus * 0.8);
  const projectedValue = projectFutureValue(goal.currentSavings, actualMonthly, weightedReturn, monthsRemaining);
  const feasibility = getFeasibility(projectedValue, goal.targetAmount);

  const strategyBase = {
    goalId: goal.id,
    goalTitle: goal.title,
    targetAmount: goal.targetAmount,
    currentSavings: goal.currentSavings,
    monthsRemaining,
    requiredMonthlySaving: Math.max(requiredMonthlySaving, 0),
    recommendedAllocation: allocation,
    projectedValue,
    feasibility,
  };

  const rationale = `Based on your ${monthsRemaining}-month timeline and an expected blended return of ${weightedReturn.toFixed(1)}%, ` +
    `you need to invest ₹${Math.ceil(Math.max(requiredMonthlySaving, 0)).toLocaleString()} per month. ` +
    (feasibility === 'on_track' ? `Your goal is well on track.` :
      feasibility === 'achievable' ? `With consistent investing, you can achieve this goal.` :
        feasibility === 'stretch' ? `This is achievable but will require discipline and possible lifestyle adjustments.` :
          `This goal may need a longer timeline or higher savings. Consider revising your target date.`);

  // Use AI-enhanced action steps if available
  const actionSteps = await getActionStepsWithAI(goal, strategyBase);

  return {
    ...strategyBase,
    rationale,
    actionSteps,
  };
}

export async function planAllGoals(userData: UserFinancialData): Promise<GoalStrategy[]> {
  const sortedGoals = userData.goals
    .sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

  const strategies: GoalStrategy[] = [];
  for (const goal of sortedGoals) {
    const strategy = await planGoal(goal, userData);
    strategies.push(strategy);
  }

  return strategies;
}

export function analyzeTrends(userData: UserFinancialData) {
  const monthlyIncome = getMonthlyIncome(userData);
  const monthlyExpenses = getMonthlyExpenses(userData);
  const needsExpenses = userData.expenses
    .filter(e => e.spendingType === 'need')
    .reduce((sum, e) => {
      if (e.frequency === 'monthly') return sum + e.amount;
      if (e.frequency === 'quarterly') return sum + e.amount / 3;
      return sum + e.amount / 12;
    }, 0);
  const wantsExpenses = monthlyExpenses - needsExpenses;
  const savings = monthlyIncome - monthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? (savings / monthlyIncome) * 100 : 0;

  const spendingBreakdown = Object.entries(
    userData.expenses.reduce((acc, e) => {
      const monthly = e.frequency === 'monthly' ? e.amount : e.frequency === 'quarterly' ? e.amount / 3 : e.amount / 12;
      acc[e.category] = (acc[e.category] || 0) + monthly;
      return acc;
    }, {} as Record<string, number>)
  ).map(([category, amount]) => ({
    category,
    amount,
    percentage: monthlyExpenses > 0 ? (amount / monthlyExpenses) * 100 : 0,
    spendingType: userData.expenses.find(e => e.category === category)?.spendingType ?? 'want',
  }));

  return {
    monthlyIncome,
    monthlyExpenses,
    needsExpenses,
    wantsExpenses,
    savings,
    savingsRate,
    spendingBreakdown,
    needs50wants30savings20: {
      needs: (needsExpenses / monthlyIncome) * 100,
      wants: (wantsExpenses / monthlyIncome) * 100,
      savings: savingsRate,
    },
  };
}
