import { randomUUID } from 'crypto';

// ─── Types returned by the simulator ────────────────────────────────────────

export interface SimAccount {
  id: string;
  bank: string;
  accountNumber: string;
  accountType: 'savings';
  balance: number;
  currency: 'INR';
  ifscCode: string;
  holderName: string;
}

export interface SimTransaction {
  id: string;
  accountId: string;
  date: string;        // ISO date YYYY-MM-DD
  description: string;
  amount: number;      // always positive
  category: 'food' | 'shopping' | 'transport' | 'subscription' | 'income' | 'utilities' | 'health' | 'entertainment';
  type: 'debit' | 'credit';
}

export interface SimLoan {
  id: string;
  bank: string;
  loanType: 'home' | 'personal' | 'car' | 'education';
  principal: number;
  outstanding: number;
  emi: number;
  interestRate: number;
  tenureMonths: number;
  startDate: string;
  endDate: string;
}

export interface SimInvestment {
  id: string;
  bank: string;
  investmentType: 'fd' | 'rd' | 'mutual_fund' | 'ppf';
  name: string;
  investedAmount: number;
  currentValue: number;
  interestRate: number;
  maturityDate: string;
}

export interface SimBankData {
  account: SimAccount;
  transactions: SimTransaction[];
  loan: SimLoan | null;
  investment: SimInvestment | null;
}

// ─── Bank metadata ───────────────────────────────────────────────────────────

const BANK_META: Record<string, { ifscPrefix: string; fundNames: string[] }> = {
  HDFC: {
    ifscPrefix: 'HDFC0',
    fundNames: ['HDFC Equity Fund', 'HDFC Balanced Advantage', 'HDFC Short Term Debt'],
  },
  ICICI: {
    ifscPrefix: 'ICIC0',
    fundNames: ['ICICI Pru Bluechip', 'ICICI Pru Balanced Advantage', 'ICICI Liquid Fund'],
  },
  SBI: {
    ifscPrefix: 'SBIN0',
    fundNames: ['SBI Bluechip Fund', 'SBI Magnum Income', 'SBI Savings Fund'],
  },
  Axis: {
    ifscPrefix: 'UTIB0',
    fundNames: ['Axis Long Term Equity', 'Axis Bluechip Fund', 'Axis Liquid Fund'],
  },
};

// ─── Deterministic-ish seed helper ───────────────────────────────────────────

function seededRng(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(31, h) + seed.charCodeAt(i) | 0;
  }
  return function () {
    h ^= h << 13; h ^= h >> 17; h ^= h << 5;
    return ((h >>> 0) / 0xFFFFFFFF);
  };
}

function randInt(rng: () => number, min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randChoice<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

// ─── Transaction data pools ───────────────────────────────────────────────────

const TX_POOL: Record<SimTransaction['category'], { descriptions: string[]; amountRange: [number, number] }> = {
  food: {
    descriptions: ['Swiggy Order', 'Zomato Delivery', 'BigBasket Groceries', 'DMart Purchase',
      'Café Coffee Day', 'McDonald\'s', 'Domino\'s Pizza', 'Haldiram\'s', 'Saravana Bhavan'],
    amountRange: [80, 1800],
  },
  shopping: {
    descriptions: ['Amazon Purchase', 'Flipkart Order', 'Myntra Fashion', 'Reliance Digital',
      'Croma Electronics', 'Nykaa Order', 'Decathlon Sports', 'IKEA Purchase'],
    amountRange: [200, 12000],
  },
  transport: {
    descriptions: ['Ola Cab', 'Uber Ride', 'Metro Card Recharge', 'Petrol - HP Pump',
      'IRCTC Train Ticket', 'IndiGo Flight', 'Rapido Bike Taxi', 'Bus Pass Renewal'],
    amountRange: [50, 6000],
  },
  subscription: {
    descriptions: ['Netflix Subscription', 'Spotify Premium', 'Amazon Prime', 'Hotstar Premium',
      'Jio Recharge', 'YouTube Premium', 'Microsoft 365', 'Notion Pro'],
    amountRange: [100, 1500],
  },
  income: {
    descriptions: ['Salary Credit', 'Freelance Payment', 'Consulting Fee', 'Dividend Credit',
      'Interest Credit', 'Refund Received', 'Bonus Credit'],
    amountRange: [15000, 120000],
  },
  utilities: {
    descriptions: ['BESCOM Electricity Bill', 'BWSSB Water Bill', 'Piped Gas Bill',
      'Broadband Bill - Airtel', 'Mobile Bill - Vi', 'LPG Cylinder Booking'],
    amountRange: [200, 5000],
  },
  health: {
    descriptions: ['Apollo Pharmacy', 'Fortis Hospital', 'Max Healthcare', 'Practo Consult',
      'HealthifyMe Pro', 'PharmEasy Order', 'Bajaj Allianz Health Premium'],
    amountRange: [150, 25000],
  },
  entertainment: {
    descriptions: ['BookMyShow Tickets', 'PVR Cinemas', 'Lenskart Purchase', 'Naukri Premium',
      'Steam Games', 'Kindle Books', 'Cricket Live Streaming'],
    amountRange: [200, 3000],
  },
};

const CATEGORIES = Object.keys(TX_POOL) as SimTransaction['category'][];
const DEBIT_CATEGORIES: SimTransaction['category'][] = ['food', 'shopping', 'transport', 'subscription', 'utilities', 'health', 'entertainment'];

// ─── Date helpers ─────────────────────────────────────────────────────────────

function isoDate(d: Date) {
  return d.toISOString().split('T')[0];
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

// ─── Main simulator ───────────────────────────────────────────────────────────

export function simulateBankData(bank: string, phone: string): SimBankData {
  if (!BANK_META[bank]) throw new Error(`Unknown bank: ${bank}`);

  const rng = seededRng(`${bank}:${phone}`);
  const meta = BANK_META[bank];

  // ── Account ────────────────────────────────────────────────────────────────
  const accountId = randomUUID();
  const accSuffix = String(Math.floor(rng() * 90000000) + 10000000);
  const balance = randInt(rng, 12000, 450000);

  const account: SimAccount = {
    id: accountId,
    bank,
    accountNumber: `${accSuffix}`,
    accountType: 'savings',
    balance,
    currency: 'INR',
    ifscCode: `${meta.ifscPrefix}${String(randInt(rng, 1000, 9999))}`,
    holderName: `User ${phone.slice(-4)}`,
  };

  // ── Transactions ───────────────────────────────────────────────────────────
  const txCount = randInt(rng, 30, 80);
  const transactions: SimTransaction[] = [];

  // Ensure at least 2 income credits
  for (let i = 0; i < 2; i++) {
    const [min, max] = TX_POOL.income.amountRange;
    const amount = randInt(rng, min, max);
    transactions.push({
      id: randomUUID(),
      accountId,
      date: isoDate(daysAgo(randInt(rng, 1, 90))),
      description: randChoice(rng, TX_POOL.income.descriptions),
      amount,
      category: 'income',
      type: 'credit',
    });
  }

  // Remaining transactions — weighted towards debit categories
  for (let i = 2; i < txCount; i++) {
    const isIncome = rng() < 0.08; // ~8% chance of extra income credit
    const category: SimTransaction['category'] = isIncome
      ? 'income'
      : randChoice(rng, DEBIT_CATEGORIES);
    const [min, max] = TX_POOL[category].amountRange;
    const amount = randInt(rng, min, max);
    transactions.push({
      id: randomUUID(),
      accountId,
      date: isoDate(daysAgo(randInt(rng, 1, 90))),
      description: randChoice(rng, TX_POOL[category].descriptions),
      amount,
      category,
      type: category === 'income' ? 'credit' : 'debit',
    });
  }

  // Sort newest-first
  transactions.sort((a, b) => b.date.localeCompare(a.date));

  // ── Loan (60% probability) ─────────────────────────────────────────────────
  let loan: SimLoan | null = null;
  if (rng() < 0.6) {
    const loanTypes: SimLoan['loanType'][] = ['home', 'personal', 'car', 'education'];
    const loanType = randChoice(rng, loanTypes);
    const principalMap: Record<SimLoan['loanType'], [number, number]> = {
      home:      [2500000, 8000000],
      personal:  [100000,  800000],
      car:       [300000,  1500000],
      education: [200000,  2000000],
    };
    const [pMin, pMax] = principalMap[loanType];
    const principal = randInt(rng, pMin, pMax);
    const outstanding = Math.floor(principal * (0.3 + rng() * 0.7));
    const interestRate = parseFloat((7 + rng() * 8).toFixed(2));
    const tenureMonths = randChoice(rng, [36, 60, 84, 120, 180, 240]);
    const startDate = daysAgo(randInt(rng, 180, 1800));
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + tenureMonths);
    const emi = Math.round((outstanding * (interestRate / 1200)) / (1 - Math.pow(1 + interestRate / 1200, -tenureMonths)));

    loan = {
      id: randomUUID(),
      bank,
      loanType,
      principal,
      outstanding,
      emi,
      interestRate,
      tenureMonths,
      startDate: isoDate(startDate),
      endDate: isoDate(endDate),
    };
  }

  // ── Investment (55% probability) ───────────────────────────────────────────
  let investment: SimInvestment | null = null;
  if (rng() < 0.55) {
    const invTypes: SimInvestment['investmentType'][] = ['fd', 'rd', 'mutual_fund', 'ppf'];
    const invType = randChoice(rng, invTypes);
    const invNameMap: Record<SimInvestment['investmentType'], string> = {
      fd: `${bank} Fixed Deposit`,
      rd: `${bank} Recurring Deposit`,
      mutual_fund: randChoice(rng, meta.fundNames),
      ppf: 'Public Provident Fund',
    };
    const investedAmount = randInt(rng, 10000, 500000);
    const interestRate = parseFloat((5.5 + rng() * 6).toFixed(2));
    const months = randInt(rng, 12, 84);
    const currentValue = Math.round(investedAmount * Math.pow(1 + interestRate / 100, months / 12));
    const maturity = new Date();
    maturity.setMonth(maturity.getMonth() + months);

    investment = {
      id: randomUUID(),
      bank,
      investmentType: invType,
      name: invNameMap[invType],
      investedAmount,
      currentValue,
      interestRate,
      maturityDate: isoDate(maturity),
    };
  }

  return { account, transactions, loan, investment };
}
