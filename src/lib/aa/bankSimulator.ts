/**
 * Simulates realistic financial data for Indian banks.
 * Generates accounts, transactions, loans, and investments.
 */

import type { BankCode } from './sessionStore';

// ── Types ────────────────────────────────────────────────────────────────────

export interface SimulatedAccount {
  account_number: string;
  account_type: 'savings' | 'current';
  bank_name: BankCode;
  ifsc: string;
  balance: number;
  currency: 'INR';
  holder_name: string;
}

export interface SimulatedTransaction {
  amount: number;
  type: 'debit' | 'credit';
  category: 'food' | 'shopping' | 'transport' | 'subscription' | 'income' | 'utilities' | 'health';
  description: string;
  date: string; // ISO date string
}

export interface SimulatedLoan {
  loan_type: 'home' | 'car' | 'personal' | 'education';
  bank_name: BankCode;
  principal: number;
  outstanding: number;
  emi: number;
  interest_rate: number;
  tenure_months: number;
  disbursed_date: string;
}

export interface SimulatedInvestment {
  investment_type: 'mutual_fund' | 'fixed_deposit' | 'recurring_deposit';
  bank_name: BankCode;
  name: string;
  units?: number;
  nav?: number;
  invested_amount: number;
  current_value: number;
  maturity_date?: string;
}

export interface BankData {
  account: SimulatedAccount;
  transactions: SimulatedTransaction[];
  loan: SimulatedLoan | null;
  investments: SimulatedInvestment[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number, decimals = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Returns a random date within the past `days` days as an ISO string */
function randomPastDate(days = 90): string {
  const d = new Date();
  d.setDate(d.getDate() - randInt(1, days));
  return d.toISOString().split('T')[0];
}

function randomFutureDate(years = 5): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + randInt(1, years));
  return d.toISOString().split('T')[0];
}

// ── Bank meta ─────────────────────────────────────────────────────────────────

const BANK_META: Record<BankCode, { ifscPrefix: string; accountPrefix: string; holderNames: string[] }> = {
  HDFC: {
    ifscPrefix: 'HDFC0',
    accountPrefix: '50100',
    holderNames: ['Arjun Mehta', 'Priya Sharma', 'Rahul Verma', 'Sneha Patel'],
  },
  ICICI: {
    ifscPrefix: 'ICIC0',
    accountPrefix: '00491',
    holderNames: ['Vikram Singh', 'Ananya Roy', 'Karthik Nair', 'Deepa Iyer'],
  },
  SBI: {
    ifscPrefix: 'SBIN0',
    accountPrefix: '32059',
    holderNames: ['Suresh Babu', 'Kavitha Reddy', 'Mohan Rao', 'Lakshmi Devi'],
  },
  AXIS: {
    ifscPrefix: 'UTIB0',
    accountPrefix: '91700',
    holderNames: ['Nitin Gupta', 'Pooja Jain', 'Sanjay Kumar', 'Ritu Kapoor'],
  },
};

// ── Transaction templates ────────────────────────────────────────────────────

const TX_TEMPLATES = {
  food: [
    'Zomato Order', 'Swiggy Order', 'BigBasket Groceries', 'DMart Purchase',
    'Restaurant - Mainland China', 'McDonald\'s India', 'Cafe Coffee Day',
    'Reliance Smart Grocery', 'Amazon Fresh', 'Local Kirana Store',
  ],
  shopping: [
    'Amazon India', 'Flipkart Purchase', 'Myntra Fashion', 'Ajio Shopping',
    'Meesho Order', 'Nykaa Beauty', 'Lifestyle Stores', 'Max Fashion',
    'H&M India', 'Tanishq Jewellery',
  ],
  transport: [
    'Uber Cab', 'Ola Ride', 'IRCTC Train Ticket', 'IndiGo Airlines',
    'Rapido Bike', 'BMTC Bus Pass', 'BEST Bus Recharge', 'HP Petrol Pump',
    'Indian Oil Petrol', 'Metro Card Recharge',
  ],
  subscription: [
    'Netflix India', 'Amazon Prime', 'Hotstar Subscription', 'Spotify Premium',
    'YouTube Premium', 'Jio Recharge', 'Airtel Postpaid', 'Vi Recharge',
    'BSE Star MF SIP', 'Gym Membership - Cult.fit',
  ],
  income: [
    'Salary Credit - Employer', 'Freelance Payment', 'Interest Credit',
    'Dividend Credit', 'Rental Income', 'Bonus Credit', 'Reimbursement Credit',
  ],
  utilities: [
    'BESCOM Electricity Bill', 'BWSSB Water Bill', 'Tata Power Electricity',
    'Mahanagar Gas Bill', 'Airtel Broadband', 'ACT Fibernet', 'LPG Cylinder Booking',
  ],
  health: [
    'Apollo Pharmacy', 'Practo Consultation', 'Cult.fit Membership',
    '1mg Medicine Order', 'Max Healthcare Hospital', 'Star Health Insurance Premium',
    'Netmeds Online Pharmacy',
  ],
};

const CATEGORY_AMOUNTS: Record<SimulatedTransaction['category'], [number, number]> = {
  food:         [80, 2500],
  shopping:     [299, 12000],
  transport:    [50, 4500],
  subscription: [99, 1999],
  income:       [25000, 150000],
  utilities:    [200, 3500],
  health:       [100, 5000],
};

// ── Generator functions ───────────────────────────────────────────────────────

function generateAccount(bank: BankCode): SimulatedAccount {
  const meta = BANK_META[bank];
  const accountNumber = meta.accountPrefix + String(randInt(100000, 999999)).padStart(6, '0');
  const ifsc = meta.ifscPrefix + String(randInt(1000, 9999));

  return {
    account_number: accountNumber,
    account_type: 'savings',
    bank_name: bank,
    ifsc,
    balance: randInt(15000, 250000),
    currency: 'INR',
    holder_name: pick(meta.holderNames),
  };
}

function generateTransactions(count: number): SimulatedTransaction[] {
  const categories = Object.keys(TX_TEMPLATES) as SimulatedTransaction['category'][];
  const txs: SimulatedTransaction[] = [];

  // Ensure at least 2 income credits
  for (let i = 0; i < 2; i++) {
    const desc = pick(TX_TEMPLATES.income);
    txs.push({
      amount: randInt(CATEGORY_AMOUNTS.income[0], CATEGORY_AMOUNTS.income[1]),
      type: 'credit',
      category: 'income',
      description: desc,
      date: randomPastDate(90),
    });
  }

  const remaining = count - 2;
  for (let i = 0; i < remaining; i++) {
    const category = pick(categories.filter(c => c !== 'income'));
    const [min, max] = CATEGORY_AMOUNTS[category];
    txs.push({
      amount: randInt(min, max),
      type: 'debit',
      category,
      description: pick(TX_TEMPLATES[category]),
      date: randomPastDate(90),
    });
  }

  // Sort descending by date (newest first)
  return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function generateLoan(bank: BankCode): SimulatedLoan | null {
  if (Math.random() < 0.45) return null; // ~45% chance of no loan

  const loanTypes: SimulatedLoan['loan_type'][] = ['home', 'car', 'personal', 'education'];
  const type = pick(loanTypes);

  const principals: Record<SimulatedLoan['loan_type'], [number, number]> = {
    home:      [2500000, 8000000],
    car:       [400000, 1500000],
    personal:  [100000, 500000],
    education: [300000, 1200000],
  };

  const rates: Record<SimulatedLoan['loan_type'], [number, number]> = {
    home:      [8.5, 10.5],
    car:       [9.0, 11.5],
    personal:  [11.0, 16.0],
    education: [8.0, 12.5],
  };

  const tenures: Record<SimulatedLoan['loan_type'], number[]> = {
    home:      [120, 180, 240, 300],
    car:       [36, 48, 60, 72],
    personal:  [12, 24, 36, 48],
    education: [60, 84, 120],
  };

  const principal = randInt(principals[type][0], principals[type][1]);
  const rate = randFloat(rates[type][0], rates[type][1]);
  const tenure = pick(tenures[type]);
  const outstanding = Math.round(principal * randFloat(0.3, 0.95));

  // EMI formula: P × r(1+r)^n / ((1+r)^n - 1)
  const monthlyRate = rate / 100 / 12;
  const emi = Math.round(
    (outstanding * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
    (Math.pow(1 + monthlyRate, tenure) - 1)
  );

  return {
    loan_type: type,
    bank_name: bank,
    principal,
    outstanding,
    emi,
    interest_rate: rate,
    tenure_months: tenure,
    disbursed_date: randomPastDate(365 * 3),
  };
}

function generateInvestments(bank: BankCode): SimulatedInvestment[] {
  if (Math.random() < 0.25) return []; // 25% chance of no investments

  const count = randInt(1, 3);
  const results: SimulatedInvestment[] = [];

  const mfNames = [
    'Axis Bluechip Fund - Direct Growth',
    'HDFC Top 100 Fund - Direct Growth',
    'SBI Small Cap Fund - Direct Growth',
    'ICICI Prudential Technology Fund',
    'Mirae Asset Large Cap Fund',
    'Parag Parikh Flexi Cap Fund',
    'Nippon India Small Cap Fund',
  ];

  const fdNames = [
    'Fixed Deposit - 1 Year',
    'Fixed Deposit - 2 Years',
    'Tax Saver FD - 5 Years',
    'Senior Citizen FD - 3 Years',
  ];

  for (let i = 0; i < count; i++) {
    const isMF = Math.random() > 0.35;
    if (isMF) {
      const invested = randInt(5000, 200000);
      const nav = randFloat(20, 500);
      const units = parseFloat((invested / nav).toFixed(3));
      const currentNav = parseFloat((nav * randFloat(0.85, 1.45)).toFixed(2));
      results.push({
        investment_type: 'mutual_fund',
        bank_name: bank,
        name: pick(mfNames),
        units,
        nav: currentNav,
        invested_amount: invested,
        current_value: Math.round(units * currentNav),
      });
    } else {
      const invested = randInt(10000, 500000);
      const rate = randFloat(6.5, 7.8);
      const months = pick([12, 24, 36, 60]);
      const currentValue = Math.round(invested * Math.pow(1 + rate / 100 / 4, (months / 12) * 4));
      results.push({
        investment_type: 'fixed_deposit',
        bank_name: bank,
        name: pick(fdNames),
        invested_amount: invested,
        current_value: currentValue,
        maturity_date: randomFutureDate(3),
      });
    }
  }

  return results;
}

// ── Public API ────────────────────────────────────────────────────────────────

export function simulateBankData(bank: BankCode): BankData {
  const txCount = randInt(30, 80);
  return {
    account: generateAccount(bank),
    transactions: generateTransactions(txCount),
    loan: generateLoan(bank),
    investments: generateInvestments(bank),
  };
}
