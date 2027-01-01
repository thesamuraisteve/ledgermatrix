import { describe, expect, it } from 'vitest';
import type { CategoryEnvelope, Transaction } from '../src/types.js';
import {
  classifyEnvelopeStatus,
  computeCashFlowSeries,
  computeEnvelopeRollover,
  computeMonthlyBudgetSnapshot,
  computeSpendingBreakdown,
  shiftMonth
} from '../src/core/budget.js';
import { dollarsToCents } from '../src/core/money.js';

const sampleEnvelopes: CategoryEnvelope[] = [
  {
    id: 'housing',
    name: 'Housing',
    color: '#38bdf8',
    monthlyBudgetCents: dollarsToCents(2000),
    rollover: false,
    essential: true
  },
  {
    id: 'groceries',
    name: 'Groceries',
    color: '#34d399',
    monthlyBudgetCents: dollarsToCents(500),
    rollover: true,
    essential: true
  },
  {
    id: 'fun',
    name: 'Fun',
    color: '#f472b6',
    monthlyBudgetCents: dollarsToCents(200),
    rollover: false,
    essential: false
  }
];

describe('zero-based budget & envelope rollover engine', () => {
  it('computes Ready to Assign, net cash flow, and savings rate accurately', () => {
    const txs: Transaction[] = [
      { id: '1', date: '2026-04-01', description: 'Salary', amountCents: 400_000, type: 'income', categoryId: 'income', tags: [] },
      { id: '2', date: '2026-04-02', description: 'Rent', amountCents: 200_000, type: 'expense', categoryId: 'housing', tags: [] },
      { id: '3', date: '2026-04-05', description: 'Market', amountCents: 42_000, type: 'expense', categoryId: 'groceries', tags: [] },
      { id: '4', date: '2026-04-10', description: 'Concert', amountCents: 25_000, type: 'expense', categoryId: 'fun', tags: [] }
    ];

    const snap = computeMonthlyBudgetSnapshot('2026-04', sampleEnvelopes, txs);
    expect(snap.incomeCents).toBe(400_000);
    expect(snap.totalBudgetedCents).toBe(270_000);
    expect(snap.readyToAssignCents).toBe(130_000);
    expect(snap.totalExpenseCents).toBe(267_000);
    expect(snap.netCashFlowCents).toBe(133_000);

    const groceries = snap.envelopeSummaries.find((s) => s.envelope.id === 'groceries')!;
    const fun = snap.envelopeSummaries.find((s) => s.envelope.id === 'fun')!;
    expect(groceries.status).toBe('warning'); // 420 / 500 = 84%
    expect(fun.status).toBe('overspent'); // 250 / 200 = 125%
    expect(fun.availableCents).toBe(-5_000);
  });

  it('carries forward cumulative rollover surpluses and deficits across months', () => {
    const txs: Transaction[] = [
      // Feb: budget 500, spent 350 => +150 carry
      { id: 'a', date: '2026-02-10', description: 'Feb Food', amountCents: 35_000, type: 'expense', categoryId: 'groceries', tags: [] },
      // Mar: budget 500, spent 600 => +150 - 100 = +50 carry into Apr
      { id: 'b', date: '2026-03-14', description: 'Mar Food', amountCents: 60_000, type: 'expense', categoryId: 'groceries', tags: [] }
    ];

    const rollover = computeEnvelopeRollover(sampleEnvelopes[1]!, txs, '2026-04');
    expect(rollover).toBe(5_000);

    // Non-rollover envelope always has 0 rollover
    expect(computeEnvelopeRollover(sampleEnvelopes[0]!, txs, '2026-04')).toBe(0);
  });

  it('respects per-month budget overrides during rollover accumulation', () => {
    const envWithOverride: CategoryEnvelope = {
      ...sampleEnvelopes[1]!,
      monthlyOverrides: { '2026-03': 70_000 }
    };
    const txs: Transaction[] = [
      { id: 'b', date: '2026-03-14', description: 'Mar Food', amountCents: 60_000, type: 'expense', categoryId: 'groceries', tags: [] }
    ];
    expect(computeEnvelopeRollover(envWithOverride, txs, '2026-04')).toBe(10_000);
  });

  it('classifies healthy, warning (>=80%), and overspent (>100%) thresholds', () => {
    expect(classifyEnvelopeStatus(7999, 10000)).toBe('healthy');
    expect(classifyEnvelopeStatus(8000, 10000)).toBe('warning');
    expect(classifyEnvelopeStatus(10000, 10000)).toBe('warning');
    expect(classifyEnvelopeStatus(10001, 10000)).toBe('overspent');
  });

  it('generates multi-month cash-flow series and sorted spending breakdown slices', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2025-12', 1)).toBe('2026-01');

    const txs: Transaction[] = [
      { id: '1', date: '2026-03-01', description: 'Pay', amountCents: 300_000, type: 'income', categoryId: 'income', tags: [] },
      { id: '2', date: '2026-03-05', description: 'Rent', amountCents: 180_000, type: 'expense', categoryId: 'housing', tags: [] },
      { id: '3', date: '2026-04-01', description: 'Pay', amountCents: 320_000, type: 'income', categoryId: 'income', tags: [] },
      { id: '4', date: '2026-04-06', description: 'Rent', amountCents: 180_000, type: 'expense', categoryId: 'housing', tags: [] },
      { id: '5', date: '2026-04-08', description: 'Groceries', amountCents: 60_000, type: 'expense', categoryId: 'groceries', tags: [] }
    ];

    const series = computeCashFlowSeries(txs, '2026-04', 2);
    expect(series).toHaveLength(2);
    expect(series[0]!.netCents).toBe(120_000);
    expect(series[1]!.netCents).toBe(80_000);

    const slices = computeSpendingBreakdown('2026-04', sampleEnvelopes, txs);
    expect(slices[0]!.categoryId).toBe('housing');
    expect(slices[0]!.sharePct).toBe(75);
    expect(slices[1]!.categoryId).toBe('groceries');
    expect(slices[1]!.sharePct).toBe(25);
  });
});
