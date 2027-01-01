import { describe, expect, it } from 'vitest';
import {
  renderCashFlowBarChart,
  renderDebtComparisonChart,
  renderForecastLineChart,
  renderSpendingDonutChart
} from '../src/charts/svgCharts.js';
import {
  computeCashFlowSeries,
  computeMonthlyBudgetSnapshot,
  computeSpendingBreakdown
} from '../src/core/budget.js';
import { compareDebtStrategies } from '../src/core/debt.js';
import { computeNetWorthForecast } from '../src/core/forecast.js';
import { createEmptyWorkspace, createRealisticDemoWorkspace } from '../src/core/sampleData.js';

describe('custom SVG chart renderers & demo workspace integrity', () => {
  it('renders cash-flow, donut, forecast, and debt SVGs without NaN coordinates', () => {
    const demo = createRealisticDemoWorkspace('2026-04');

    const cashSvg = renderCashFlowBarChart(
      computeCashFlowSeries(demo.transactions, '2026-04', 6),
      'USD'
    );
    expect(cashSvg).toContain('<svg');
    expect(cashSvg).not.toContain('NaN');
    expect(cashSvg).not.toContain('>$0.00<');
    expect(cashSvg).toContain('>$0<');

    const donutSvg = renderSpendingDonutChart(
      computeSpendingBreakdown('2026-04', demo.envelopes, demo.transactions),
      'USD'
    );
    expect(donutSvg).toContain('data-filter-category=');
    expect(donutSvg).not.toContain('NaN');

    const forecastSvg = renderForecastLineChart(
      computeNetWorthForecast({
        startMonth: '2026-04',
        monthlyIncomeCents: 650_000,
        assumptions: demo.forecast,
        debts: demo.debts,
        extraDebtPaymentCents: demo.settings.extraDebtPaymentCents
      }),
      'EUR'
    );
    expect(forecastSvg).toContain('<svg');
    expect(forecastSvg).toContain('€');
    expect(forecastSvg).not.toContain('NaN');
    expect(forecastSvg).not.toContain('>€0.00<');
    expect(forecastSvg).toContain('>€0<');

    const debtSvg = renderDebtComparisonChart(
      compareDebtStrategies(demo.debts, demo.settings.extraDebtPaymentCents, '2026-04'),
      'GBP'
    );
    expect(debtSvg).toContain('debt-avalanche-line');
    expect(debtSvg).toContain('debt-snowball-line');
    expect(debtSvg).toContain('debt-gap-fill');
    expect(debtSvg).not.toContain('NaN');
    expect(debtSvg).not.toContain('>£0.00<');
    expect(debtSvg).toContain('>£0<');
  });

  it('starts blank workspaces cleanly with zeroed balances and zero ready-to-assign', () => {
    const empty = createEmptyWorkspace('2026-04');
    const snap = computeMonthlyBudgetSnapshot('2026-04', empty.envelopes, empty.transactions);
    expect(snap.readyToAssignCents).toBe(0);
    expect(snap.totalBudgetedCents).toBe(0);
    expect(snap.essentialSpendCents).toBe(0);
    expect(empty.forecast.liquidCashCents).toBe(0);
    expect(empty.forecast.investmentBalanceCents).toBe(0);
    expect(empty.debts).toHaveLength(0);
  });

  it('produces a valid realistic multi-month demo workspace with strong debt strategy contrast', () => {
    const demo = createRealisticDemoWorkspace('2026-04');
    expect(demo.transactions.length).toBeGreaterThan(80);
    expect(demo.envelopes.length).toBe(8);
    const cmp = compareDebtStrategies(demo.debts, demo.settings.extraDebtPaymentCents, '2026-04');
    expect(cmp.interestSavedWithAvalancheCents).toBeGreaterThan(50_000);
    expect(cmp.monthsSavedWithAvalanche).toBeGreaterThanOrEqual(2);
  });
});
