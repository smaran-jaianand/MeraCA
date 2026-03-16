import { z } from 'zod';

export const IncomeSourceSchema = z.object({
  id: z.string(),
  type: z.enum(['salary', 'business', 'freelance', 'rental', 'dividends', 'other']),
  description: z.string().min(1, 'Description is required'),
  amount: z.number().positive('Amount must be positive'),
  frequency: z.enum(['monthly', 'quarterly', 'annual']),
  taxable: z.boolean(),
});

export const ExpenseItemSchema = z.object({
  id: z.string(),
  category: z.string().min(1, 'Category is required'),
  description: z.string().min(1, 'Description is required'),
  amount: z.number().positive('Amount must be positive'),
  frequency: z.enum(['monthly', 'quarterly', 'annual']),
  spendingType: z.enum(['need', 'want']),
});

export const InvestmentEntrySchema = z.object({
  id: z.string(),
  type: z.enum(['mutual_fund', 'stocks', 'fd', 'ppf', 'nps', 'real_estate', 'gold', 'other']),
  name: z.string().min(1, 'Investment name is required'),
  currentValue: z.number().min(0, 'Current value cannot be negative'),
  monthlyContribution: z.number().min(0, 'Monthly contribution cannot be negative'),
  expectedReturn: z.number().min(0).max(100, 'Expected return must be between 0-100%'),
  startDate: z.string().min(1, 'Start date is required'),
});

export const FinancialGoalSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Goal title is required'),
  category: z.enum(['retirement', 'home', 'education', 'emergency_fund', 'vehicle', 'travel', 'wedding', 'other']),
  targetAmount: z.number().positive('Target amount must be positive'),
  currentSavings: z.number().min(0, 'Current savings cannot be negative'),
  targetDate: z.string().min(1, 'Target date is required'),
  priority: z.enum(['high', 'medium', 'low']),
  notes: z.string().optional(),
});

export const UserFinancialDataSchema = z.object({
  incomeSources: z.array(IncomeSourceSchema),
  expenses: z.array(ExpenseItemSchema),
  investments: z.array(InvestmentEntrySchema),
  goals: z.array(FinancialGoalSchema),
  lastUpdated: z.string(),
});

export type IncomeSourceInput = z.infer<typeof IncomeSourceSchema>;
export type ExpenseItemInput = z.infer<typeof ExpenseItemSchema>;
export type InvestmentEntryInput = z.infer<typeof InvestmentEntrySchema>;
export type FinancialGoalInput = z.infer<typeof FinancialGoalSchema>;
export type UserFinancialDataInput = z.infer<typeof UserFinancialDataSchema>;
