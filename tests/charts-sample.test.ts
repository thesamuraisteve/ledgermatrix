import { describe, expect, it } from 'vitest';
import {
  renderCashFlowBarChart,
  renderDebtComparisonChart,
  renderForecastLineChart,
  renderSpendingDonutChart
} from '../src/charts/svgCharts.js';
import { computeCashFlowSeries, computeSpendingBreakdown } from '../src/core/budget.js';
import { compareDebtStrategies } from '../src/core/debt.js';
import { computeNetWorthForecast } from '../src/core/forecast.js';
import { createRealisticDemoWorkspace } from '../src/core/sampleData.js';

describe('custom SVG chart renderers & demo workspace integrity', () => {
  it('renders cash-flow, donut, forecast, and debt SVGs without NaN coordinates', () => {
    const demo = createRealisticDemoWorkspace('2026-04');

    const cashSvg = renderCashFlowBarChart(
      computeCashFlowSeries(demo.transactions, '2026-04', 6),
      'USD'
    );
    expect(cashSvg).toContain('<svg');
    expect(cashSvg).not.toContain('NaN');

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

    const debtSvg = renderDebtComparisonChart(
      compareDebtStrategies(demo.debts, demo.settings.extraDebtPaymentCents, '2026-04'),
      'GBP'
    );
    expect(debtSvg).toContain('debt-avalanche-line');
    expect(debtSvg).toContain('debt-snowball-line');
    expect(debtSvg).not.toContain('NaN');
  });

  it('produces a valid realistic multi-month demo workspace with diverging debt strategies', () => {
    const demo = createRealisticDemoWorkspace('2026-04');
    expect(demo.transactions.length).toBeGreaterThan(80);
    expect(demo.envelopes.length).toBe(8);
    const cmp = compareDebtStrategies(demo.debts, demo.settings.extraDebtPaymentCents, '2026-04');
    expect(cmp.interestSavedWithAvalancheCents).toBeGreaterThan(0);
  });
});
