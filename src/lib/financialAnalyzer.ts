// Financial analysis service for wealth planning recommendations
import { FinancialProfile, Recommendation, WealthAnalysis, UserFinancialData } from '@/types';
import { loadUserData } from '@/lib/dataService';
import { generateFinancialInsights } from '@/lib/aiService';

/**
 * Analyze financial profile and generate recommendations
 * @param profile Financial profile data
 * @returns Wealth analysis with recommendations
 */
export async function analyzeWealth(profile: FinancialProfile): Promise<WealthAnalysis> {
  // Generate recommendations based on financial profile (now with optional AI)
  const recommendations = await generateRecommendations(profile);

  // Calculate summary metrics
  const summary = calculateSummaryMetrics(profile, recommendations);

  return {
    profile,
    recommendations,
    summary,
  };
}

/**
 * Generate personalized financial recommendations
 * @param profile Financial profile data
 * @returns Array of recommendations
 */
async function generateRecommendations(profile: FinancialProfile): Promise<Recommendation[]> {
  const recommendations: Recommendation[] = [];

  // 1. Idle cash utilization recommendation
  const idleCashAccounts = profile.accounts.filter(
    account => account.type === 'bank' && account.balance > 50000
  );

  if (idleCashAccounts.length > 0) {
    const totalIdleCash = idleCashAccounts.reduce(
      (sum, account) => sum + account.balance,
      0
    );

    // Try to use AI for personalized insights
    const aiDescription = await generateFinancialInsights(
      `User has ₹${totalIdleCash.toLocaleString()} in idle savings earning minimal interest.`,
      'recommendations'
    );

    recommendations.push({
      id: 'rec_1',
      type: 'idle_cash_utilization',
      title: 'Utilize Idle Cash',
      description: aiDescription || `You have ₹${totalIdleCash.toLocaleString()} sitting idle in savings accounts earning minimal interest.`,
      potentialSavings: totalIdleCash * 0.06,
      priority: 'high',
      rationale: 'Idle cash in savings accounts earns minimal interest compared to other investment opportunities. By reallocating these funds, you could potentially earn 6-8% annual returns through debt funds or fixed deposits.',
      actionSteps: [
        'Transfer ₹50,000 to Liquid Mutual Funds for better returns',
        'Keep 3 months of emergency fund in savings account',
        'Consider short-term debt funds for remaining amount'
      ]
    });
  }

  // 2. Debt optimization recommendation
  const highInterestDebt = profile.accounts.filter(
    account => account.type === 'credit_card' && account.balance < -10000
  );

  if (highInterestDebt.length > 0) {
    const totalHighInterestDebt = Math.abs(
      highInterestDebt.reduce((sum, account) => sum + account.balance, 0)
    );

    // Try to use AI for personalized insights
    const aiDescription = await generateFinancialInsights(
      `User has high-interest credit card debt of ₹${totalHighInterestDebt.toLocaleString()}.`,
      'recommendations'
    );

    recommendations.push({
      id: 'rec_2',
      type: 'debt_optimization',
      title: 'Pay Off High-Interest Debt',
      description: aiDescription || `You have high-interest credit card debt of ₹${totalHighInterestDebt.toLocaleString()}.`,
      potentialSavings: totalHighInterestDebt * 0.03,
      priority: 'high',
      rationale: 'Credit cards typically charge 36% annual interest, making them the most expensive form of debt. Paying off this debt is equivalent to earning a guaranteed 36% return on investment.',
      actionSteps: [
        'Allocate monthly surplus to pay off credit card debt',
        'Consider balance transfer to lower interest card',
        'Avoid new purchases on credit card until debt is paid'
      ]
    });
  }

  // 3. Investment opportunity recommendation
  const monthlyIncome = profile.transactions
    .filter(txn => txn.type === 'credit' && txn.category === 'Income')
    .reduce((sum, txn) => sum + txn.amount, 0);

  const monthlyExpenses = profile.transactions
    .filter(txn => txn.type === 'debit' && txn.category !== 'Investment')
    .reduce((sum, txn) => sum + txn.amount, 0);

  const monthlySurplus = monthlyIncome - monthlyExpenses;

  if (monthlySurplus > 10000) {
    // Try to use AI for personalized insights
    const aiDescription = await generateFinancialInsights(
      `User has monthly surplus of ₹${monthlySurplus.toLocaleString()} available for investment.`,
      'recommendations'
    );

    recommendations.push({
      id: 'rec_3',
      type: 'investment_opportunity',
      title: 'Increase Monthly Investments',
      description: aiDescription || `You have a monthly surplus of ₹${monthlySurplus.toLocaleString()} that can be invested.`,
      potentialSavings: monthlySurplus * 0.08 * 12,
      priority: 'medium',
      rationale: 'With a consistent monthly surplus, increasing your systematic investment plan (SIP) contributions can significantly boost your long-term wealth through the power of compounding.',
      actionSteps: [
        'Increase mutual fund SIP by ₹5,000 monthly',
        'Consider index funds for diversified exposure',
        'Review portfolio allocation quarterly'
      ]
    });
  }

  return recommendations;
}

/**
 * Calculate summary metrics for the dashboard
 * @param profile Financial profile
 * @param recommendations Generated recommendations
 * @returns Summary metrics
 */
function calculateSummaryMetrics(
  profile: FinancialProfile,
  recommendations: Recommendation[]
): WealthAnalysis['summary'] {
  // Calculate idle cash (excess bank balances)
  const idleCash = profile.accounts
    .filter(account => account.type === 'bank')
    .reduce((sum, account) => sum + Math.max(0, account.balance - 50000), 0);

  // Calculate high interest debt
  const highInterestDebt = Math.abs(
    profile.accounts
      .filter(account => account.type === 'credit_card')
      .reduce((sum, account) => sum + Math.min(0, account.balance), 0)
  );

  // Count investment opportunities
  const investmentOpportunities = recommendations.filter(
    rec => rec.type === 'investment_opportunity'
  ).length;

  return {
    idleCash,
    highInterestDebt,
    investmentOpportunities,
  };
}

/**
 * Fetch financial profile from user data
 * @returns Promise resolving to financial profile
 */
export async function fetchFinancialProfile(): Promise<FinancialProfile> {
  // In a server context, this would load user data from a database
  // For now, return an empty profile that will be populated with user input
  const userData = typeof window !== 'undefined' ? loadUserData() : { incomeSources: [], expenses: [], investments: [], goals: [], lastUpdated: new Date().toISOString() };

  return convertUserDataToProfile(userData);
}

/**
 * Convert user financial data to profile format
 * @param userData User financial data from storage
 * @returns Formatted financial profile
 */
export function convertUserDataToProfile(userData: UserFinancialData): FinancialProfile {
  // Calculate totals from user data
  const totalAssets = userData.investments.reduce((sum, inv) => sum + inv.currentValue, 0);
  const totalLiabilities = 0; // Could be calculated from expense data if needed

  return {
    accounts: [],
    transactions: [],
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}