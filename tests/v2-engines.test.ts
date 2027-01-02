import { describe, expect, it } from 'vitest';
import type { Account, CategorizationRule, RecurringTemplate, Transaction } from '../src/types.js';
import {
  computeAnnualizedCents,
  computeMonthlyEquivalentCents,
  computeSubscriptionRadar,
  getScheduledDaysInMonth,
  postRecurringForMonth
} from '../src/engines/recurring.js';
import {
  computeFireProjection,
  computeRealAnnualReturnPct
} from '../src/engines/forecast.js';
import {
  computeAccountBalances,
  computeNetAccountTotalCents,
  createDefaultAccounts,
  createDefaultCategorizationRules,
  matchCategorizationRule
} from '../src/engines/accounts.js';
import {
  detectCsvColumnMapping,
  importTransactionsFromCsv,
  parseCsv
} from '../src/core/csv.js';
import { createDefaultEnvelopes, createRealisticDemoWorkspace } from '../src/core/sampleData.js';
import { dollarsToCents } from '../src/core/money.js';
import { renderFireProjectionChart } from '../src/charts/svgCharts.js';

describe('v2.0 Recurring Bills & Subscription Radar engine', () => {
  const sampleTemplates: RecurringTemplate[] = [
    {
      id: 'rent',
      name: 'Apartment Rent',
      amountCents: dollarsToCents(2000),
      type: 'expense',
      categoryId: 'housing',
      cadence: 'monthly',
      dayOfMonth: 1,
      isSubscription: false,
      flaggedUnused: false,
      tags: ['rent'],
      active: true,
      postedMonths: []
    },
    {
      id: 'biweekly_cleaner',
      name: 'Biweekly Laundry & Transit Pass',
      amountCents: dollarsToCents(50),
      type: 'expense',
      categoryId: 'transport',
      cadence: 'biweekly',
      dayOfMonth: 5,
      isSubscription: false,
      flaggedUnused: false,
      tags: ['commute'],
      active: true,
      postedMonths: []
    },
    {
      id: 'netflix',
      name: 'Netflix 4K',
      amountCents: dollarsToCents(20),
      type: 'expense',
      categoryId: 'fun',
      cadence: 'monthly',
      dayOfMonth: 12,
      isSubscription: true,
      flaggedUnused: true,
      tags: ['subscriptions'],
      active: true,
      postedMonths: []
    },
    {
      id: 'annual_cloud',
      name: 'Annual Cloud Storage',
      amountCents: dollarsToCents(120),
      type: 'expense',
      categoryId: 'fun',
      cadence: 'annual',
      dayOfMonth: 20,
      annualMonth: 4,
      isSubscription: true,
      flaggedUnused: true,
      tags: ['cloud'],
      active: true,
      postedMonths: []
    }
  ];

  it('calculates exact annualized and monthly-equivalent burn across monthly, biweekly, and annual cadences', () => {
    expect(computeAnnualizedCents(sampleTemplates[0]!)).toBe(dollarsToCents(24_000)); // 2000 * 12
    expect(computeAnnualizedCents(sampleTemplates[1]!)).toBe(dollarsToCents(1300)); // 50 * 26
    expect(computeAnnualizedCents(sampleTemplates[3]!)).toBe(dollarsToCents(120)); // 120 * 1
    expect(computeMonthlyEquivalentCents(sampleTemplates[3]!)).toBe(dollarsToCents(10)); // 120 / 12
  });

  it('schedules biweekly occurrences twice per month and annual bills only in their renewal month', () => {
    expect(getScheduledDaysInMonth(sampleTemplates[1]!, '2026-04')).toEqual([5, 19]);
    expect(getScheduledDaysInMonth(sampleTemplates[3]!, '2026-04')).toEqual([20]);
    expect(getScheduledDaysInMonth(sampleTemplates[3]!, '2026-05')).toEqual([]);
  });

  it('computes Subscription Radar annual burn, unused savings estimator, and sorted due-date calendar strip', () => {
    const radar = computeSubscriptionRadar(sampleTemplates, '2026-04', 7);
    // Annual burn: 24,000 + 1,300 + 240 + 120 = 25,660
    expect(radar.totalAnnualBurnCents).toBe(dollarsToCents(25_660));
    // Subscriptions burn: 240 (Netflix) + 120 (Cloud) = 360
    expect(radar.subscriptionAnnualBurnCents).toBe(dollarsToCents(360));
    expect(radar.unusedCount).toBe(2);
    expect(radar.unusedAnnualSavingsCents).toBe(dollarsToCents(360));
    expect(radar.unusedMonthlySavingsCents).toBe(dollarsToCents(30));
    // 10-year compounded value of $30/mo at 7% must exceed principal ($3,600)
    expect(radar.unusedTenYearInvestedCents).toBeGreaterThan(dollarsToCents(5000));
    // Calendar events sorted chronologically: Day 1, 5, 12, 19, 20
    expect(radar.upcomingEvents.map((e) => e.dayOfMonth)).toEqual([1, 5, 12, 19, 20]);
    expect(radar.dueUnpostedCount).toBe(4);
  });

  it('posts biweekly bills twice and skips annual bills outside their renewal month idempotently', () => {
    const mayResult = postRecurringForMonth(sampleTemplates, '2026-05');
    // Rent (1) + Biweekly (2) + Netflix (1) = 4 created; Annual (April) skipped
    expect(mayResult.createdTransactions).toHaveLength(4);
    expect(mayResult.createdTransactions.filter((t) => t.recurringTemplateId === 'biweekly_cleaner')).toHaveLength(2);
    expect(mayResult.createdTransactions.some((t) => t.recurringTemplateId === 'annual_cloud')).toBe(false);

    // Re-running for same month creates 0 duplicates
    const dupRun = postRecurringForMonth(mayResult.updatedTemplates, '2026-05');
    expect(dupRun.createdTransactions).toHaveLength(0);
  });
});

describe('v2.0 FIRE / Coast-FIRE & Net-Worth Projection engine', () => {
  it('computes Fisher-exact real annual return adjusted for inflation', () => {
    // (1.07 / 1.02) - 1 = 0.0490196... => 4.90%
    expect(computeRealAnnualReturnPct(7, 2)).toBe(4.9);
    expect(computeRealAnnualReturnPct(7, 0)).toBe(7);
  });

  it('computes exact FI Target at 4% vs 3.5% Safe Withdrawal Rate', () => {
    const baseInput = {
      startMonth: '2026-04',
      monthlyIncomeCents: dollarsToCents(8000),
      monthlyExpensesCents: dollarsToCents(4000), // $48k/yr
      debts: [],
      extraDebtPaymentCents: 0
    };

    const swr4 = computeFireProjection({
      ...baseInput,
      assumptions: {
        liquidCashCents: dollarsToCents(20_000),
        investmentBalanceCents: dollarsToCents(80_000),
        savingsRatePct: 50,
        annualReturnPct: 8,
        investmentAllocationPct: 90,
        targetRunwayMonths: 6,
        horizonYears: 25,
        inflationPct: 2.5,
        safeWithdrawalRatePct: 4.0
      }
    });

    const swr35 = computeFireProjection({
      ...baseInput,
      assumptions: {
        liquidCashCents: dollarsToCents(20_000),
        investmentBalanceCents: dollarsToCents(80_000),
        savingsRatePct: 50,
        annualReturnPct: 8,
        investmentAllocationPct: 90,
        targetRunwayMonths: 6,
        horizonYears: 25,
        inflationPct: 2.5,
        safeWithdrawalRatePct: 3.5
      }
    });

    // $48,000 / 0.04 = $1,200,000
    expect(swr4.fiTargetCents).toBe(dollarsToCents(1_200_000));
    // $48,000 / 0.035 = $1,371,428.57
    expect(swr35.fiTargetCents).toBeGreaterThan(swr4.fiTargetCents);
    expect(swr4.monthsToFi).not.toBeNull();
    expect(swr35.monthsToFi).not.toBeNull();
    expect(swr35.monthsToFi!).toBeGreaterThan(swr4.monthsToFi!);
  });

  it('tracks inflation-adjusted real vs nominal growth and detects $100k, $250k, $500k, and FI milestones', () => {
    const res = computeFireProjection({
      startMonth: '2026-04',
      monthlyIncomeCents: dollarsToCents(9000),
      monthlyExpensesCents: dollarsToCents(3500), // $42k/yr => $1.05M FI target
      assumptions: {
        liquidCashCents: dollarsToCents(15_000),
        investmentBalanceCents: dollarsToCents(50_000),
        savingsRatePct: 55,
        annualReturnPct: 8.5,
        investmentAllocationPct: 90,
        targetRunwayMonths: 6,
        horizonYears: 20,
        inflationPct: 2.5,
        safeWithdrawalRatePct: 4.0
      },
      debts: [],
      extraDebtPaymentCents: 0
    });

    expect(res.yearlyPoints).toHaveLength(21); // Year 0 .. Year 20
    expect(res.endingNominalNetWorthCents).toBeGreaterThan(res.endingRealNetWorthCents);
    expect(res.fiReached).toBe(true);
    expect(res.fiDate).not.toBeNull();
    expect(res.coastFireTargetTodayCents).toBeLessThan(res.fiTargetCents);

    const ms100k = res.milestones.find((m) => m.id === 'ms_100k')!;
    const ms250k = res.milestones.find((m) => m.id === 'ms_250k')!;
    const ms500k = res.milestones.find((m) => m.id === 'ms_500k')!;
    const msFi = res.milestones.find((m) => m.id === 'ms_fi')!;

    expect(ms100k.reached).toBe(true);
    expect(ms250k.reached).toBe(true);
    expect(ms500k.reached).toBe(true);
    expect(msFi.reached).toBe(true);
    expect(ms100k.monthIndex!).toBeLessThan(ms250k.monthIndex!);
    expect(ms250k.monthIndex!).toBeLessThan(ms500k.monthIndex!);
    expect(ms500k.monthIndex!).toBeLessThan(msFi.monthIndex!);
  });

  it('renders the FIRE SVG trajectory chart with FI target and milestone badges without NaN coordinates', () => {
    const demo = createRealisticDemoWorkspace('2026-04');
    const fire = computeFireProjection({
      startMonth: '2026-04',
      monthlyIncomeCents: dollarsToCents(6500),
      monthlyExpensesCents: dollarsToCents(3800),
      assumptions: demo.forecast,
      debts: demo.debts,
      extraDebtPaymentCents: demo.settings.extraDebtPaymentCents
    });

    const svg = renderFireProjectionChart(fire, 'USD');
    expect(svg).toContain('<svg');
    expect(svg).toContain('fire-target-line');
    expect(svg).toContain('fire-milestone');
    expect(svg).not.toContain('NaN');
  });
});

describe('v2.0 Multi-Account Rollups & Smart Auto-Categorization Rules', () => {
  it('rolls up Checking, Savings, Credit Card, and Investment balances from opening + transactions', () => {
    const accounts: Account[] = createDefaultAccounts({ zeroBalance: true });
    accounts[0]!.openingBalanceCents = dollarsToCents(2000); // Checking
    accounts[1]!.openingBalanceCents = dollarsToCents(5000); // Savings
    accounts[2]!.openingBalanceCents = dollarsToCents(-300); // Credit Card
    accounts[3]!.openingBalanceCents = dollarsToCents(10_000); // Investment

    const txs: Transaction[] = [
      { id: '1', date: '2026-04-01', description: 'Salary', amountCents: dollarsToCents(3000), type: 'income', categoryId: 'income', accountId: 'acct_checking', tags: [] },
      { id: '2', date: '2026-04-02', description: 'Rent', amountCents: dollarsToCents(1500), type: 'expense', categoryId: 'housing', accountId: 'acct_checking', tags: [] },
      { id: '3', date: '2026-04-05', description: 'Uber', amountCents: dollarsToCents(45), type: 'expense', categoryId: 'transport', accountId: 'acct_credit', tags: [] },
      { id: '4', date: '2026-04-06', description: 'Interest', amountCents: dollarsToCents(25), type: 'income', categoryId: 'income', accountId: 'acct_savings', tags: [] },
      { id: '5', date: '2026-04-07', description: 'Dividend', amountCents: dollarsToCents(150), type: 'income', categoryId: 'income', accountId: 'acct_investment', tags: [] }
    ];

    const summaries = computeAccountBalances(accounts, txs);
    const byId = new Map(summaries.map((s) => [s.account.id, s]));

    expect(byId.get('acct_checking')!.balanceCents).toBe(dollarsToCents(3500));
    expect(byId.get('acct_savings')!.balanceCents).toBe(dollarsToCents(5025));
    expect(byId.get('acct_credit')!.balanceCents).toBe(dollarsToCents(-345));
    expect(byId.get('acct_investment')!.balanceCents).toBe(dollarsToCents(10_150));
    expect(computeNetAccountTotalCents(summaries)).toBe(dollarsToCents(18_330));
  });

  it('matches default and custom keyword auto-categorization rules case-insensitively', () => {
    const envelopes = createDefaultEnvelopes();
    const rules = createDefaultCategorizationRules();

    const uberMatch = matchCategorizationRule('UBER *TRIP AIRPORT', rules, envelopes);
    expect(uberMatch?.categoryId).toBe('transport');
    expect(uberMatch?.accountId).toBe('acct_credit');

    const wooliesMatch = matchCategorizationRule('Woolworths Metro Sydney', rules, envelopes);
    expect(wooliesMatch?.categoryId).toBe('groceries');

    const tjMatch = matchCategorizationRule("Trader Joe's #412", rules, envelopes);
    expect(tjMatch?.categoryId).toBe('groceries');

    const netflixMatch = matchCategorizationRule('NETFLIX.COM MONTHLY', rules, envelopes);
    expect(netflixMatch?.categoryId).toBe('fun');

    expect(matchCategorizationRule('Unknown Random Shop', rules, envelopes)).toBeNull();
  });

  it('ignores paused rules and prefers the most specific longest keyword match', () => {
    const envelopes = createDefaultEnvelopes();
    const rules: CategorizationRule[] = [
      { id: 'r1', keyword: 'coffee', categoryId: 'dining', enabled: true },
      { id: 'r2', keyword: 'coffee beans wholesale', categoryId: 'groceries', enabled: true },
      { id: 'r3', keyword: 'uber', categoryId: 'transport', enabled: false }
    ];

    expect(matchCategorizationRule('Coffee Beans Wholesale Co', rules, envelopes)?.categoryId).toBe('groceries');
    expect(matchCategorizationRule('Uber Eats', rules, envelopes)).toBeNull();
  });

  it('automatically applies keyword rules during bank CSV import when CSV has no category column', () => {
    const csv = [
      'Date,Description,Amount',
      '2026-04-02,UBER TRIP DOWNTOWN,-28.40',
      '2026-04-03,WOOLWORTHS SUPERMARKET,-114.65',
      '2026-04-04,TRADER JOES MARKET,-62.10',
      '2026-04-05,RANDOM HARDWARE STORE,-19.00'
    ].join('\r\n');

    const rows = parseCsv(csv);
    const mapping = detectCsvColumnMapping(rows[0]!);
    const envelopes = createDefaultEnvelopes();
    const rules = createDefaultCategorizationRules();

    const imported = importTransactionsFromCsv(rows, mapping, envelopes, {
      hasHeader: true,
      fallbackCategoryId: 'fun',
      rules,
      defaultAccountId: 'acct_checking'
    });

    expect(imported.transactions).toHaveLength(4);
    expect(imported.transactions[0]!.categoryId).toBe('transport');
    expect(imported.transactions[0]!.accountId).toBe('acct_credit');
    expect(imported.transactions[1]!.categoryId).toBe('groceries');
    expect(imported.transactions[2]!.categoryId).toBe('groceries');
    expect(imported.transactions[3]!.categoryId).toBe('fun'); // fallback
    expect(imported.transactions[3]!.accountId).toBe('acct_checking');
  });
});
