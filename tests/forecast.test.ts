import { describe, expect, it } from 'vitest';
import {
  computeEmergencyRunway,
  computeGoalProgress,
  computeNetWorthForecast
} from '../src/core/forecast.js';
import { dollarsToCents } from '../src/core/money.js';

describe('12-month net-worth forecast, emergency runway, and goals', () => {
  it('compounds investments, grows cash, and pays down debt across 12 months', () => {
    const points = computeNetWorthForecast({
      startMonth: '2026-04',
      monthlyIncomeCents: dollarsToCents(6000),
      assumptions: {
        liquidCashCents: dollarsToCents(10_000),
        investmentBalanceCents: dollarsToCents(30_000),
        savingsRatePct: 25, // $1,500/mo saved
        annualReturnPct: 12, // 1%/mo for clean math check
        investmentAllocationPct: 80, // $1,200/mo invested, $300/mo cash
        targetRunwayMonths: 6
      },
      debts: [
        {
          id: 'd1',
          name: 'Card',
          balanceCents: dollarsToCents(2000),
          apr: 12,
          minPaymentCents: dollarsToCents(200)
        }
      ],
      extraDebtPaymentCents: dollarsToCents(200),
      horizonMonths: 12
    });

    expect(points).toHaveLength(13); // month 0 .. month 12
    expect(points[0]!.netWorthCents).toBe(dollarsToCents(38_000)); // 10k + 30k - 2k
    // Month 1 cash: 10,000 + 300 = 10,300
    expect(points[1]!.cashCents).toBe(dollarsToCents(10_300));
    // Month 1 investments: 30,000 * 1.01 + 1,200 = 31,500
    expect(points[1]!.investmentsCents).toBe(dollarsToCents(31_500));
    // Debt is paid off well before month 12
    expect(points[12]!.debtCents).toBe(0);
    expect(points[12]!.netWorthCents).toBeGreaterThan(points[0]!.netWorthCents);
    expect(points[12]!.cumulativeSavingsCents).toBe(dollarsToCents(18_000));
  });

  it('classifies emergency runway as critical, building, or strong with exact gap cents', () => {
    const strong = computeEmergencyRunway(dollarsToCents(18_000), dollarsToCents(3000), 6);
    expect(strong.runwayMonths).toBe(6);
    expect(strong.status).toBe('strong');
    expect(strong.gapCents).toBe(0);

    const building = computeEmergencyRunway(dollarsToCents(10_500), dollarsToCents(3000), 6);
    expect(building.runwayMonths).toBe(3.5);
    expect(building.status).toBe('building');
    expect(building.gapCents).toBe(dollarsToCents(7500));

    const critical = computeEmergencyRunway(dollarsToCents(3000), dollarsToCents(3000), 6);
    expect(critical.status).toBe('critical');
  });

  it('calculates savings goal percentage and ETA months cleanly', () => {
    const progress = computeGoalProgress({
      id: 'g1',
      name: 'Trip',
      targetCents: dollarsToCents(4000),
      currentCents: dollarsToCents(1500),
      monthlyContributionCents: dollarsToCents(500),
      color: '#22d3ee'
    });
    expect(progress.progressPct).toBe(37.5);
    expect(progress.remainingCents).toBe(dollarsToCents(2500));
    expect(progress.monthsToTarget).toBe(5);

    const done = computeGoalProgress({
      id: 'g2',
      name: 'Done',
      targetCents: dollarsToCents(1000),
      currentCents: dollarsToCents(1200),
      monthlyContributionCents: 0,
      color: '#10b981'
    });
    expect(done.progressPct).toBe(100);
    expect(done.monthsToTarget).toBe(0);
  });
});
