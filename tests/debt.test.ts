import { describe, expect, it } from 'vitest';
import type { DebtAccount } from '../src/types.js';
import { compareDebtStrategies, computeMonthlyInterestCents, simulateDebtPayoff } from '../src/core/debt.js';
import { dollarsToCents } from '../src/core/money.js';

const classicDebts: DebtAccount[] = [
  {
    id: 'small_low_apr',
    name: 'Small Low-APR Loan',
    balanceCents: dollarsToCents(2000),
    apr: 5.0,
    minPaymentCents: dollarsToCents(80)
  },
  {
    id: 'large_high_apr',
    name: 'High-APR Credit Card',
    balanceCents: dollarsToCents(6000),
    apr: 24.0,
    minPaymentCents: dollarsToCents(180)
  },
  {
    id: 'mid_apr',
    name: 'Personal Loan',
    balanceCents: dollarsToCents(3500),
    apr: 12.0,
    minPaymentCents: dollarsToCents(110)
  }
];

describe('Debt Snowball vs Avalanche amortization engine', () => {
  it('computes exact monthly interest in integer cents', () => {
    expect(computeMonthlyInterestCents(600_000, 24)).toBe(12_000);
    expect(computeMonthlyInterestCents(0, 24)).toBe(0);
    expect(computeMonthlyInterestCents(500_000, 0)).toBe(0);
  });

  it('proves Avalanche saves interest over Snowball when highest APR has larger balance', () => {
    const cmp = compareDebtStrategies(classicDebts, dollarsToCents(300), '2026-04');

    expect(cmp.snowball.unpayable).toBe(false);
    expect(cmp.avalanche.unpayable).toBe(false);
    expect(cmp.avalanche.totalInterestCents).toBeLessThan(cmp.snowball.totalInterestCents);
    expect(cmp.interestSavedWithAvalancheCents).toBeGreaterThan(0);
    expect(cmp.recommendedStrategy).toBe('avalanche');

    // Payoff order check: Snowball finishes smallest balance first; Avalanche attacks 24% card first
    expect(cmp.snowball.payoffOrder[0]!.debtId).toBe('small_low_apr');
    expect(cmp.avalanche.payoffOrder[0]!.debtId).toBe('large_high_apr');

    // Final schedule point reaches exact zero remaining balance
    expect(cmp.avalanche.schedule[cmp.avalanche.schedule.length - 1]!.totalRemainingCents).toBe(0);
    expect(cmp.snowball.schedule[cmp.snowball.schedule.length - 1]!.totalRemainingCents).toBe(0);
  });

  it('reduces total payoff time and interest when extra monthly payment increases', () => {
    const base = simulateDebtPayoff(classicDebts, 0, 'avalanche', '2026-04');
    const boosted = simulateDebtPayoff(classicDebts, dollarsToCents(400), 'avalanche', '2026-04');

    expect(boosted.monthsToPayoff).toBeLessThan(base.monthsToPayoff);
    expect(boosted.totalInterestCents).toBeLessThan(base.totalInterestCents);
  });

  it('flags unpayable negative-amortization debt scenarios instead of looping infinitely', () => {
    const unpayableDebt: DebtAccount[] = [
      {
        id: 'bad',
        name: 'Predatory Loan',
        balanceCents: dollarsToCents(10_000),
        apr: 36.0, // $300/mo interest
        minPaymentCents: dollarsToCents(100) // < $300/mo interest
      }
    ];
    const res = simulateDebtPayoff(unpayableDebt, 0, 'avalanche', '2026-04');
    expect(res.unpayable).toBe(true);
  });

  it('handles empty debt list cleanly', () => {
    const cmp = compareDebtStrategies([], dollarsToCents(200), '2026-04');
    expect(cmp.snowball.monthsToPayoff).toBe(0);
    expect(cmp.avalanche.totalInterestCents).toBe(0);
    expect(cmp.recommendedStrategy).toBe('tie');
  });
});
