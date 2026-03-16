// ─── Persona configuration types ─────────────────────────────────────────────

export interface PersonaLoanConfig {
  type: 'home' | 'personal' | 'car' | 'education';
  principal: number;
  interestRate: number;       // annual %
  tenureMonths: number;
  emiDay: number;             // day of month EMI is due
  disbursedMonthsAgo: number; // how many months back was it taken
  collateral?: string;
}

export interface PersonaInvestmentConfig {
  type: 'mutual_fund' | 'fd' | 'rd' | 'ppf';
  name: string;
  amount: number;             // lump-sum or total invested so far
  rate: number;               // annual interest/return %
  tenureMonths: number;       // total tenure
  startedMonthsAgo: number;
  isRecurring: boolean;
  recurringAmount?: number;   // monthly SIP/RD amount (if isRecurring)
  recurringDay?: number;      // day of month (if isRecurring)
  details?: Record<string, unknown>;
}

export interface PersonaGoalConfig {
  name: string;
  type: 'emergency_fund' | 'retirement' | 'house' | 'vehicle' | 'education' | 'vacation' | 'wedding' | 'other';
  target: number;
  monthlyContribution: number;
  monthsActive: number;       // how many months contributions have been made
  priority: 1 | 2 | 3 | 4 | 5;
  icon: string;
  color: string;
  targetMonthsFromNow: number;
}

export interface PersonaRecurringConfig {
  name: string;
  type: 'rent' | 'loan_emi' | 'utility' | 'subscription' | 'insurance' | 'education' | 'other';
  amount: number;
  day: number;               // day of month
  method: 'UPI' | 'NACH' | 'card' | 'NEFT' | 'standing_instruction';
  automated: boolean;
  linkedLoan?: boolean;      // true = this corresponds to the persona's loan EMI
}

export interface PersonaConfig {
  name: string;
  email: string;             // always @demo.test
  bank: 'HDFC' | 'ICICI' | 'SBI' | 'Axis';
  phone: string;
  openingBalance: number;
  incomeAmount: number;
  incomeDay: number;         // salary credit day
  spendProfile: 'frugal' | 'moderate' | 'heavy';
  loan: PersonaLoanConfig | null;
  investment: PersonaInvestmentConfig | null;
  goals: PersonaGoalConfig[];
  recurring: PersonaRecurringConfig[];
}

// ─── 6 Demo Personas ──────────────────────────────────────────────────────────

export const PERSONAS: PersonaConfig[] = [
  // ── 1. Rahul Sharma — HDFC — Fresher (₹45K/mo) ───────────────────────────
  {
    name: 'Rahul Sharma',
    email: 'rahul.sharma@demo.test',
    bank: 'HDFC',
    phone: '9810001001',
    openingBalance: 62000,
    incomeAmount: 45000,
    incomeDay: 1,
    spendProfile: 'moderate',
    loan: {
      type: 'personal',
      principal: 200000,
      interestRate: 13.5,
      tenureMonths: 36,
      emiDay: 5,
      disbursedMonthsAgo: 14,
    },
    investment: {
      type: 'fd',
      name: 'HDFC Fixed Deposit',
      amount: 50000,
      rate: 7.1,
      tenureMonths: 24,
      startedMonthsAgo: 8,
      isRecurring: false,
      details: { fd_number: 'HDFC-FD-001001', compounding: 'quarterly', auto_renewal: false },
    },
    goals: [
      {
        name: 'Emergency Fund',
        type: 'emergency_fund',
        target: 135000,
        monthlyContribution: 8000,
        monthsActive: 4,
        priority: 1,
        icon: 'shield',
        color: '#22C55E',
        targetMonthsFromNow: 13,
      },
      {
        name: 'New Laptop',
        type: 'other',
        target: 80000,
        monthlyContribution: 5000,
        monthsActive: 3,
        priority: 3,
        icon: 'laptop',
        color: '#2962FF',
        targetMonthsFromNow: 10,
      },
    ],
    recurring: [
      { name: 'Netflix', type: 'subscription', amount: 649, day: 15, method: 'card', automated: true },
      { name: 'BESCOM Electricity Bill', type: 'utility', amount: 820, day: 10, method: 'UPI', automated: false },
      { name: 'Jio Prepaid Recharge', type: 'subscription', amount: 999, day: 25, method: 'UPI', automated: true },
      { name: 'HDFC Personal Loan EMI', type: 'loan_emi', amount: 0, day: 5, method: 'NACH', automated: true, linkedLoan: true },
    ],
  },

  // ── 2. Priya Patel — ICICI — IT Manager (₹1.2L/mo) ──────────────────────
  {
    name: 'Priya Patel',
    email: 'priya.patel@demo.test',
    bank: 'ICICI',
    phone: '9820002002',
    openingBalance: 285000,
    incomeAmount: 120000,
    incomeDay: 1,
    spendProfile: 'moderate',
    loan: {
      type: 'home',
      principal: 5000000,
      interestRate: 8.5,
      tenureMonths: 240,
      emiDay: 3,
      disbursedMonthsAgo: 30,
      collateral: '2BHK Apartment, Powai, Mumbai',
    },
    investment: {
      type: 'mutual_fund',
      name: 'ICICI Pru Bluechip Fund',
      amount: 10000,
      rate: 14.2,
      tenureMonths: 60,
      startedMonthsAgo: 18,
      isRecurring: true,
      recurringAmount: 10000,
      recurringDay: 7,
      details: { scheme_code: 'INF109K01VQ1', fund_house: 'ICICI Prudential', plan: 'direct', option: 'growth', folio_number: 'ICF-789012' },
    },
    goals: [
      {
        name: 'Home Renovation',
        type: 'house',
        target: 500000,
        monthlyContribution: 15000,
        monthsActive: 5,
        priority: 2,
        icon: 'home_repair_service',
        color: '#F59E0B',
        targetMonthsFromNow: 22,
      },
      {
        name: 'Aryan\'s Higher Education',
        type: 'education',
        target: 2000000,
        monthlyContribution: 20000,
        monthsActive: 4,
        priority: 1,
        icon: 'school',
        color: '#8B5CF6',
        targetMonthsFromNow: 96,
      },
    ],
    recurring: [
      { name: 'ICICI Home Loan EMI', type: 'loan_emi', amount: 0, day: 3, method: 'NACH', automated: true, linkedLoan: true },
      { name: 'Amazon Prime', type: 'subscription', amount: 1499, day: 20, method: 'card', automated: true },
      { name: 'BWSSB Water Bill', type: 'utility', amount: 350, day: 12, method: 'UPI', automated: false },
      { name: 'Airtel Broadband', type: 'utility', amount: 999, day: 8, method: 'UPI', automated: true },
      { name: 'Child School Fee', type: 'education', amount: 8500, day: 5, method: 'NEFT', automated: false },
    ],
  },

  // ── 3. Suresh Kumar — SBI — Govt Employee (₹80K/mo) ─────────────────────
  {
    name: 'Suresh Kumar',
    email: 'suresh.kumar@demo.test',
    bank: 'SBI',
    phone: '9830003003',
    openingBalance: 145000,
    incomeAmount: 80000,
    incomeDay: 1,
    spendProfile: 'frugal',
    loan: null,
    investment: {
      type: 'ppf',
      name: 'Public Provident Fund',
      amount: 150000,
      rate: 7.1,
      tenureMonths: 180,
      startedMonthsAgo: 60,
      isRecurring: true,
      recurringAmount: 12500,
      recurringDay: 5,
      details: { ppf_account_number: 'SBI-PPF-003003', contributions_this_year: 75000, interest_earned_ytd: 10650, section_80c_claimed: true },
    },
    goals: [
      {
        name: 'Retirement Corpus',
        type: 'retirement',
        target: 10000000,
        monthlyContribution: 15000,
        monthsActive: 5,
        priority: 1,
        icon: 'elderly',
        color: '#22C55E',
        targetMonthsFromNow: 180,
      },
      {
        name: 'Daughter\'s Wedding',
        type: 'wedding',
        target: 1500000,
        monthlyContribution: 10000,
        monthsActive: 5,
        priority: 2,
        icon: 'favorite',
        color: '#EC4899',
        targetMonthsFromNow: 120,
      },
    ],
    recurring: [
      { name: 'BSNL Landline + Broadband', type: 'utility', amount: 799, day: 10, method: 'UPI', automated: false },
      { name: 'LIC Premium', type: 'insurance', amount: 4200, day: 7, method: 'NEFT', automated: false },
      { name: 'Vi Mobile Bill', type: 'utility', amount: 499, day: 20, method: 'UPI', automated: true },
      { name: 'Society Maintenance', type: 'other', amount: 2500, day: 5, method: 'UPI', automated: false },
    ],
  },

  // ── 4. Anjali Mehta — Axis — Startup Employee (₹90K/mo) ─────────────────
  {
    name: 'Anjali Mehta',
    email: 'anjali.mehta@demo.test',
    bank: 'Axis',
    phone: '9840004004',
    openingBalance: 95000,
    incomeAmount: 90000,
    incomeDay: 2,
    spendProfile: 'heavy',
    loan: null,
    investment: {
      type: 'mutual_fund',
      name: 'Axis Liquid Fund',
      amount: 20000,
      rate: 7.4,
      tenureMonths: 0,   // open-ended
      startedMonthsAgo: 10,
      isRecurring: true,
      recurringAmount: 20000,
      recurringDay: 4,
      details: { scheme_code: 'INF846K01EW2', fund_house: 'Axis Mutual Fund', plan: 'direct', option: 'growth', folio_number: 'AXF-445566' },
    },
    goals: [
      {
        name: 'Startup Capital',
        type: 'other',
        target: 1000000,
        monthlyContribution: 25000,
        monthsActive: 5,
        priority: 1,
        icon: 'rocket_launch',
        color: '#EF4444',
        targetMonthsFromNow: 30,
      },
      {
        name: 'Europe Trip',
        type: 'vacation',
        target: 300000,
        monthlyContribution: 15000,
        monthsActive: 3,
        priority: 3,
        icon: 'flight',
        color: '#06B6D4',
        targetMonthsFromNow: 12,
      },
    ],
    recurring: [
      { name: 'Spotify Premium', type: 'subscription', amount: 119, day: 18, method: 'card', automated: true },
      { name: 'YouTube Premium', type: 'subscription', amount: 189, day: 18, method: 'card', automated: true },
      { name: 'GitHub Pro', type: 'subscription', amount: 750, day: 1, method: 'card', automated: true },
      { name: 'Notion Pro', type: 'subscription', amount: 800, day: 1, method: 'card', automated: true },
      { name: 'Microsoft 365', type: 'subscription', amount: 499, day: 15, method: 'card', automated: true },
      { name: 'Gym Membership', type: 'other', amount: 2500, day: 3, method: 'UPI', automated: false },
      { name: 'Airtel Postpaid', type: 'utility', amount: 799, day: 22, method: 'UPI', automated: true },
    ],
  },

  // ── 5. Vikram Singh — HDFC — Business Owner (₹2.5L/mo) ──────────────────
  {
    name: 'Vikram Singh',
    email: 'vikram.singh@demo.test',
    bank: 'HDFC',
    phone: '9850005005',
    openingBalance: 620000,
    incomeAmount: 250000,
    incomeDay: 3,
    spendProfile: 'heavy',
    loan: {
      type: 'car',
      principal: 1200000,
      interestRate: 9.5,
      tenureMonths: 60,
      emiDay: 7,
      disbursedMonthsAgo: 20,
      collateral: 'BMW 5 Series 2024',
    },
    investment: {
      type: 'mutual_fund',
      name: 'HDFC Equity Fund',
      amount: 30000,
      rate: 16.5,
      tenureMonths: 60,
      startedMonthsAgo: 24,
      isRecurring: true,
      recurringAmount: 30000,
      recurringDay: 6,
      details: { scheme_code: 'INF179K01BB8', fund_house: 'HDFC Mutual Fund', plan: 'direct', option: 'growth', folio_number: 'HDF-223344' },
    },
    goals: [
      {
        name: 'Second Property Down Payment',
        type: 'house',
        target: 5000000,
        monthlyContribution: 60000,
        monthsActive: 5,
        priority: 1,
        icon: 'apartment',
        color: '#F59E0B',
        targetMonthsFromNow: 60,
      },
      {
        name: 'Son\'s MBA Abroad',
        type: 'education',
        target: 2500000,
        monthlyContribution: 30000,
        monthsActive: 4,
        priority: 2,
        icon: 'school',
        color: '#8B5CF6',
        targetMonthsFromNow: 72,
      },
    ],
    recurring: [
      { name: 'HDFC Car Loan EMI', type: 'loan_emi', amount: 0, day: 7, method: 'NACH', automated: true, linkedLoan: true },
      { name: 'Car Insurance — BMW', type: 'insurance', amount: 12000, day: 15, method: 'NEFT', automated: false },
      { name: 'The Oberoi Club Membership', type: 'other', amount: 8500, day: 1, method: 'card', automated: true },
      { name: 'Health Insurance — Family Floater', type: 'insurance', amount: 6200, day: 10, method: 'NACH', automated: true },
      { name: 'Amazon Prime', type: 'subscription', amount: 1499, day: 20, method: 'card', automated: true },
      { name: 'Tata Sky Binge+', type: 'subscription', amount: 599, day: 5, method: 'card', automated: true },
    ],
  },

  // ── 6. Deepa Nair — SBI — Student / Part-timer (₹15K/mo) ────────────────
  {
    name: 'Deepa Nair',
    email: 'deepa.nair@demo.test',
    bank: 'SBI',
    phone: '9860006006',
    openingBalance: 18000,
    incomeAmount: 15000,
    incomeDay: 1,
    spendProfile: 'frugal',
    loan: {
      type: 'education',
      principal: 600000,
      interestRate: 10.0,
      tenureMonths: 60,
      emiDay: 10,
      disbursedMonthsAgo: 8,
      collateral: undefined,
    },
    investment: null,
    goals: [
      {
        name: 'Emergency Buffer',
        type: 'emergency_fund',
        target: 30000,
        monthlyContribution: 2000,
        monthsActive: 4,
        priority: 1,
        icon: 'savings',
        color: '#22C55E',
        targetMonthsFromNow: 8,
      },
      {
        name: 'Gaming Laptop',
        type: 'other',
        target: 60000,
        monthlyContribution: 3000,
        monthsActive: 3,
        priority: 3,
        icon: 'laptop',
        color: '#2962FF',
        targetMonthsFromNow: 14,
      },
    ],
    recurring: [
      { name: 'SBI Education Loan EMI', type: 'loan_emi', amount: 0, day: 10, method: 'NACH', automated: true, linkedLoan: true },
      { name: 'PG Hostel Rent', type: 'rent', amount: 6000, day: 1, method: 'UPI', automated: false },
      { name: 'Jio Prepaid', type: 'subscription', amount: 299, day: 20, method: 'UPI', automated: true },
    ],
  },
];
