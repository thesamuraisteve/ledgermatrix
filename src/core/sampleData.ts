import type { CategoryEnvelope, WorkspaceState } from '../types.js';
import { getCurrentMonth, shiftMonth } from './budget.js';
import { dollarsToCents } from './money.js';
import { createDefaultAccounts, createDefaultCategorizationRules } from '../engines/accounts.js';

export function createDefaultEnvelopes(options: { zeroBudget?: boolean } = {}): CategoryEnvelope[] {
  const zero = options.zeroBudget === true;
  const budget = (dollars: number) => (zero ? 0 : dollarsToCents(dollars));
  return [
    {
      id: 'housing',
      name: 'Housing & Utilities',
      color: '#38bdf8',
      monthlyBudgetCents: budget(2100),
      rollover: false,
      essential: true
    },
    {
      id: 'groceries',
      name: 'Groceries',
      color: '#34d399',
      monthlyBudgetCents: budget(650),
      rollover: true,
      essential: true
    },
    {
      id: 'transport',
      name: 'Transport & Transit',
      color: '#a78bfa',
      monthlyBudgetCents: budget(320),
      rollover: true,
      essential: true
    },
    {
      id: 'investments',
      name: 'Investments & Index',
      color: '#10b981',
      monthlyBudgetCents: budget(1200),
      rollover: false,
      essential: false
    },
    {
      id: 'emergency',
      name: 'Emergency Fund',
      color: '#22d3ee',
      monthlyBudgetCents: budget(500),
      rollover: true,
      essential: false
    },
    {
      id: 'dining',
      name: 'Dining & Coffee',
      color: '#fbbf24',
      monthlyBudgetCents: budget(300),
      rollover: false,
      essential: false
    },
    {
      id: 'fun',
      name: 'Fun & Subscriptions',
      color: '#f472b6',
      monthlyBudgetCents: budget(280),
      rollover: true,
      essential: false
    },
    {
      id: 'health',
      name: 'Health & Fitness',
      color: '#fb7185',
      monthlyBudgetCents: budget(200),
      rollover: true,
      essential: true
    }
  ];
}

export function createEmptyWorkspace(activeMonth = getCurrentMonth()): WorkspaceState {
  return {
    version: 2,
    settings: {
      currency: 'USD',
      theme: 'dark',
      activeMonth,
      extraDebtPaymentCents: 0
    },
    accounts: createDefaultAccounts({ zeroBalance: true }),
    rules: createDefaultCategorizationRules(),
    envelopes: createDefaultEnvelopes({ zeroBudget: true }),
    transactions: [],
    recurringTemplates: [],
    debts: [],
    goals: [],
    forecast: {
      liquidCashCents: 0,
      investmentBalanceCents: 0,
      savingsRatePct: 20,
      annualReturnPct: 7,
      investmentAllocationPct: 70,
      targetRunwayMonths: 6,
      horizonYears: 20,
      inflationPct: 2.5,
      safeWithdrawalRatePct: 4.0
    }
  };
}

export function createRealisticDemoWorkspace(activeMonth = getCurrentMonth()): WorkspaceState {
  const envelopes = createDefaultEnvelopes();
  const accounts = createDefaultAccounts({ zeroBalance: false });
  const rules = createDefaultCategorizationRules();
  const activeMonthNum = Number.parseInt(activeMonth.split('-')[1] || '1', 10) || 1;
  const months = [
    shiftMonth(activeMonth, -5),
    shiftMonth(activeMonth, -4),
    shiftMonth(activeMonth, -3),
    shiftMonth(activeMonth, -2),
    shiftMonth(activeMonth, -1),
    activeMonth
  ];

  const transactions: WorkspaceState['transactions'] = [];
  let seq = 1;
  const addTx = (
    month: string,
    day: number,
    description: string,
    dollars: number,
    type: 'income' | 'expense',
    categoryId: string,
    tags: string[],
    accountId: string
  ) => {
    transactions.push({
      id: `demo_tx_${seq++}`,
      date: `${month}-${String(day).padStart(2, '0')}`,
      description,
      amountCents: dollarsToCents(dollars),
      type,
      categoryId,
      accountId,
      tags
    });
  };

  // Generate 6 months of realistic cash-flow history across Checking, Savings, Credit Card & Investment
  months.forEach((m, idx) => {
    const isCurrent = idx === months.length - 1;
    const bonus = idx === 2 ? 950 : idx === 5 ? 450 : 0;

    // Income -> Checking
    addTx(m, 1, 'Bi-Weekly Payroll (Deposit 1)', 3250, 'income', 'income', ['salary', 'recurring'], 'acct_checking');
    addTx(m, 15, 'Bi-Weekly Payroll (Deposit 2)', 3250, 'income', 'income', ['salary', 'recurring'], 'acct_checking');
    if (bonus > 0) {
      addTx(m, 20, 'Design Advisory Freelance', bonus, 'income', 'income', ['side-income'], 'acct_checking');
    }

    // Housing & Utilities -> Checking
    addTx(m, 1, 'Apartment Rent', 1850, 'expense', 'housing', ['rent', 'recurring'], 'acct_checking');
    addTx(m, 8, 'Electric & Fiber Internet', 195 + (idx % 3) * 14, 'expense', 'housing', ['utilities'], 'acct_checking');

    // Groceries -> Credit Card
    addTx(m, 4, "Trader Joe's Weekly Run", 162.45 + idx * 4, 'expense', 'groceries', ['food'], 'acct_credit');
    addTx(m, 12, 'Fresh Market Groceries', 178.20 - idx * 3, 'expense', 'groceries', ['food'], 'acct_credit');
    addTx(m, 19, 'Costco Bulk Pantry', 194.80 + (idx % 2) * 28, 'expense', 'groceries', ['food', 'bulk'], 'acct_credit');
    if (!isCurrent) {
      addTx(m, 26, 'Local Produce & Bakery', 88.50, 'expense', 'groceries', ['food'], 'acct_credit');
    }

    // Transport -> Credit Card / Checking
    addTx(m, 5, 'Metro Pass & Fuel', 148 + (idx % 2) * 22, 'expense', 'transport', ['commute'], 'acct_credit');
    addTx(m, 17, 'Auto Insurance', 124.50, 'expense', 'transport', ['insurance', 'recurring'], 'acct_checking');

    // Investments & Emergency Fund -> Investment / Savings
    addTx(m, 3, 'VTI / VXUS Automated Index Buy', 1200, 'expense', 'investments', ['investing', 'recurring'], 'acct_investment');
    addTx(m, 4, 'High-Yield Emergency Transfer', 500, 'expense', 'emergency', ['savings'], 'acct_savings');

    // Dining -> Credit Card
    addTx(m, 6, 'Ramen & Izakaya Night', 74.50, 'expense', 'dining', ['social'], 'acct_credit');
    addTx(m, 14, 'Specialty Coffee & Lunches', 92.30, 'expense', 'dining', ['coffee'], 'acct_credit');
    addTx(m, 21, 'Weekend Bistro Dinner', isCurrent ? 158.90 : 86.40, 'expense', 'dining', ['social'], 'acct_credit');

    // Fun & Subscriptions -> Credit Card
    addTx(m, 9, 'Netflix & Cloud Storage Bundle', 54.99, 'expense', 'fun', ['subscriptions', 'recurring'], 'acct_credit');
    addTx(m, 18, isCurrent ? 'Concert Tickets & Indie Games' : 'Books & Cinema', isCurrent ? 185.00 : 112.00, 'expense', 'fun', ['leisure'], 'acct_credit');

    // Health -> Credit Card
    addTx(m, 10, 'Climbing Gym Membership', 89.00, 'expense', 'health', ['fitness', 'recurring'], 'acct_credit');
    if (idx % 2 === 1) {
      addTx(m, 22, 'Dental / Pharmacy Copay', 64.00, 'expense', 'health', ['medical'], 'acct_credit');
    }
  });

  return {
    version: 2,
    settings: {
      currency: 'USD',
      theme: 'dark',
      activeMonth,
      extraDebtPaymentCents: dollarsToCents(250)
    },
    accounts,
    rules,
    envelopes,
    transactions,
    recurringTemplates: [
      {
        id: 'rec_salary_biweekly',
        name: 'Bi-Weekly Payroll',
        amountCents: dollarsToCents(3250),
        type: 'income',
        categoryId: 'income',
        cadence: 'biweekly',
        dayOfMonth: 1,
        accountId: 'acct_checking',
        isSubscription: false,
        flaggedUnused: false,
        tags: ['salary'],
        active: true,
        postedMonths: [activeMonth]
      },
      {
        id: 'rec_rent',
        name: 'Apartment Rent',
        amountCents: dollarsToCents(1850),
        type: 'expense',
        categoryId: 'housing',
        cadence: 'monthly',
        dayOfMonth: 1,
        accountId: 'acct_checking',
        isSubscription: false,
        flaggedUnused: false,
        tags: ['rent'],
        active: true,
        postedMonths: [activeMonth]
      },
      {
        id: 'rec_internet',
        name: 'Fiber Gigabit Internet',
        amountCents: dollarsToCents(79),
        type: 'expense',
        categoryId: 'housing',
        cadence: 'monthly',
        dayOfMonth: 8,
        accountId: 'acct_checking',
        isSubscription: false,
        flaggedUnused: false,
        tags: ['utilities'],
        active: true,
        postedMonths: []
      },
      {
        id: 'rec_netflix',
        name: 'Netflix 4K + Streaming',
        amountCents: dollarsToCents(22.99),
        type: 'expense',
        categoryId: 'fun',
        cadence: 'monthly',
        dayOfMonth: 12,
        accountId: 'acct_credit',
        isSubscription: true,
        flaggedUnused: true,
        tags: ['subscriptions', 'streaming'],
        active: true,
        postedMonths: []
      },
      {
        id: 'rec_cloud',
        name: 'Cloud Backup & AI Tools',
        amountCents: dollarsToCents(29.99),
        type: 'expense',
        categoryId: 'fun',
        cadence: 'monthly',
        dayOfMonth: 14,
        accountId: 'acct_credit',
        isSubscription: true,
        flaggedUnused: false,
        tags: ['subscriptions', 'cloud'],
        active: true,
        postedMonths: []
      },
      {
        id: 'rec_gym',
        name: 'Climbing Gym Membership',
        amountCents: dollarsToCents(89),
        type: 'expense',
        categoryId: 'health',
        cadence: 'monthly',
        dayOfMonth: 18,
        accountId: 'acct_credit',
        isSubscription: true,
        flaggedUnused: false,
        tags: ['fitness', 'subscriptions'],
        active: true,
        postedMonths: []
      },
      {
        id: 'rec_prime_annual',
        name: 'Annual Prime & Domain Renewal',
        amountCents: dollarsToCents(179),
        type: 'expense',
        categoryId: 'fun',
        cadence: 'annual',
        dayOfMonth: 22,
        annualMonth: activeMonthNum,
        accountId: 'acct_credit',
        isSubscription: true,
        flaggedUnused: true,
        tags: ['subscriptions', 'annual'],
        active: true,
        postedMonths: []
      }
    ],
    debts: [
      {
        id: 'debt_card_1',
        name: 'Sapphire Rewards Card',
        balanceCents: dollarsToCents(9800),
        apr: 24.99,
        minPaymentCents: dollarsToCents(245)
      },
      {
        id: 'debt_auto',
        name: 'Used Hybrid Auto Loan',
        balanceCents: dollarsToCents(5400),
        apr: 6.25,
        minPaymentCents: dollarsToCents(145)
      },
      {
        id: 'debt_personal',
        name: 'Credit Union Personal Loan',
        balanceCents: dollarsToCents(3200),
        apr: 4.9,
        minPaymentCents: dollarsToCents(95)
      }
    ],
    goals: [
      {
        id: 'goal_ef',
        name: '6-Month Emergency Reserve',
        targetCents: dollarsToCents(20000),
        currentCents: dollarsToCents(14800),
        monthlyContributionCents: dollarsToCents(500),
        color: '#22d3ee'
      },
      {
        id: 'goal_japan',
        name: 'Kyoto & Tokyo Autumn Trip',
        targetCents: dollarsToCents(4500),
        currentCents: dollarsToCents(2950),
        monthlyContributionCents: dollarsToCents(300),
        color: '#f472b6'
      },
      {
        id: 'goal_home',
        name: 'Home Down Payment Seed',
        targetCents: dollarsToCents(60000),
        currentCents: dollarsToCents(26400),
        monthlyContributionCents: dollarsToCents(1200),
        color: '#10b981'
      }
    ],
    forecast: {
      liquidCashCents: dollarsToCents(14800),
      investmentBalanceCents: dollarsToCents(42500),
      savingsRatePct: 28,
      annualReturnPct: 7.5,
      investmentAllocationPct: 78,
      targetRunwayMonths: 6,
      horizonYears: 20,
      inflationPct: 2.5,
      safeWithdrawalRatePct: 4.0
    }
  };
}
