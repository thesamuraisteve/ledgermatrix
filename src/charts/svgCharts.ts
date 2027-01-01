import type {
  CurrencyCode,
  DebtComparisonResult,
  ForecastMonthPoint,
  MonthlyCashFlowPoint
} from '../types.js';
import type { CategorySpendSlice } from '../core/budget.js';
import { formatMoney } from '../core/money.js';

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 1. Monthly Cash-Flow Bar Chart (Income vs Expense bars + Net Savings trend line)
 */
export function renderCashFlowBarChart(
  points: readonly MonthlyCashFlowPoint[],
  currency: CurrencyCode
): string {
  if (points.length === 0) {
    return `<div class="chart-empty">Add transactions to visualize monthly cash flow.</div>`;
  }

  const width = 620;
  const height = 250;
  const pad = { top: 24, right: 20, bottom: 38, left: 66 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    100_00,
    ...points.map((p) => Math.max(p.incomeCents, p.expenseCents, Math.abs(p.netCents)))
  );
  const niceMax = Math.ceil(maxVal / 100_000) * 100_000 || maxVal * 1.15;

  const yOf = (cents: number) => pad.top + plotH - (Math.max(0, cents) / niceMax) * plotH;

  // Gridlines
  const gridLines: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const val = (niceMax * i) / 4;
    const y = yOf(val);
    gridLines.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="svg-grid" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${escapeAttr(formatMoney(val, currency, { compact: true }))}</text>`
    );
  }

  const slotW = plotW / points.length;
  const barW = Math.min(24, Math.max(10, slotW * 0.28));
  const bars: string[] = [];
  const netCoords: string[] = [];
  const netDots: string[] = [];

  points.forEach((p, idx) => {
    const cx = pad.left + slotW * idx + slotW / 2;
    const incY = yOf(p.incomeCents);
    const incH = Math.max(1, pad.top + plotH - incY);
    const expY = yOf(p.expenseCents);
    const expH = Math.max(1, pad.top + plotH - expY);
    const netY = yOf(Math.max(0, p.netCents));

    const tooltip = `${p.label} • Income: ${formatMoney(p.incomeCents, currency)} • Expense: ${formatMoney(p.expenseCents, currency)} • Net: ${formatMoney(p.netCents, currency, { signed: true })}`;

    bars.push(
      `<g class="chart-bar-group" data-tooltip="${escapeAttr(tooltip)}">`,
      `<rect x="${(cx - barW - 2).toFixed(1)}" y="${incY.toFixed(1)}" width="${barW.toFixed(1)}" height="${incH.toFixed(1)}" rx="4" class="bar-income"><title>${escapeAttr(tooltip)}</title></rect>`,
      `<rect x="${(cx + 2).toFixed(1)}" y="${expY.toFixed(1)}" width="${barW.toFixed(1)}" height="${expH.toFixed(1)}" rx="4" class="bar-expense"><title>${escapeAttr(tooltip)}</title></rect>`,
      `<text x="${cx.toFixed(1)}" y="${height - 12}" text-anchor="middle" class="svg-axis-label">${escapeAttr(p.label)}</text>`,
      `</g>`
    );

    netCoords.push(`${cx.toFixed(1)},${netY.toFixed(1)}`);
    netDots.push(
      `<circle cx="${cx.toFixed(1)}" cy="${netY.toFixed(1)}" r="4" class="net-dot" data-tooltip="${escapeAttr(tooltip)}"><title>${escapeAttr(tooltip)}</title></circle>`
    );
  });

  return `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="Monthly Cash Flow Chart">
        ${gridLines.join('')}
        ${bars.join('')}
        <polyline points="${netCoords.join(' ')}" fill="none" class="net-line" />
        ${netDots.join('')}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Income</span>
        <span><i class="dot" style="background:var(--accent-rose)"></i>Expenses</span>
        <span><i class="dot" style="background:var(--accent-cyan)"></i>Net Savings</span>
      </div>
    </div>
  `;
}

/**
 * 2. Spending Breakdown Donut Chart with hover tooltips & click-to-filter category attribute.
 */
export function renderSpendingDonutChart(
  slices: readonly CategorySpendSlice[],
  currency: CurrencyCode,
  activeCategoryFilter = ''
): string {
  if (slices.length === 0) {
    return `<div class="chart-empty">No expenses recorded for this month yet.</div>`;
  }

  const totalCents = slices.reduce((acc, s) => acc + s.spentCents, 0);
  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const r = 74;
  const circumference = 2 * Math.PI * r;

  let offset = 0;
  const segments = slices.map((slice) => {
    const frac = totalCents > 0 ? slice.spentCents / totalCents : 0;
    const dashLen = frac * circumference;
    const isActive = activeCategoryFilter === slice.categoryId;
    const tooltip = `${slice.name}: ${formatMoney(slice.spentCents, currency)} (${slice.sharePct.toFixed(1)}%) — Click to filter`;
    const seg = `<circle
      cx="${cx}" cy="${cy}" r="${r}"
      fill="none"
      stroke="${escapeAttr(slice.color)}"
      stroke-width="${isActive ? 28 : 24}"
      stroke-dasharray="${dashLen.toFixed(2)} ${(circumference - dashLen).toFixed(2)}"
      stroke-dashoffset="${(-offset).toFixed(2)}"
      transform="rotate(-90 ${cx} ${cy})"
      class="donut-slice ${isActive ? 'is-selected' : ''}"
      data-filter-category="${escapeAttr(slice.categoryId)}"
      data-tooltip="${escapeAttr(tooltip)}"
    ><title>${escapeAttr(tooltip)}</title></circle>`;
    offset += dashLen;
    return seg;
  });

  const legendItems = slices
    .map((s) => {
      const isActive = activeCategoryFilter === s.categoryId;
      return `
        <button type="button" class="donut-legend-row ${isActive ? 'is-selected' : ''}" data-filter-category="${escapeAttr(s.categoryId)}">
          <span class="legend-left">
            <i class="dot" style="background:${escapeAttr(s.color)}"></i>
            <span class="legend-name">${escapeAttr(s.name)}</span>
          </span>
          <span class="legend-right tabular">
            <strong>${escapeAttr(formatMoney(s.spentCents, currency))}</strong>
            <small>${s.sharePct.toFixed(1)}%</small>
          </span>
        </button>
      `;
    })
    .join('');

  return `
    <div class="donut-layout">
      <div class="donut-svg-box">
        <svg viewBox="0 0 ${size} ${size}" class="svg-donut" role="img" aria-label="Spending Breakdown Donut Chart">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" class="donut-track" stroke-width="24" />
          ${segments.join('')}
          <text x="${cx}" y="${cy - 6}" text-anchor="middle" class="donut-center-label">Total Spent</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-center-value">${escapeAttr(formatMoney(totalCents, currency, { compact: totalCents >= 10000000 }))}</text>
        </svg>
      </div>
      <div class="donut-legend">${legendItems}</div>
    </div>
  `;
}

/**
 * 3. 12-Month Net-Worth & Investment Forecast Line/Area Chart
 */
export function renderForecastLineChart(
  points: readonly ForecastMonthPoint[],
  currency: CurrencyCode
): string {
  if (points.length < 2) {
    return `<div class="chart-empty">Configure forecast assumptions to generate a 12-month trajectory.</div>`;
  }

  const width = 660;
  const height = 260;
  const pad = { top: 22, right: 24, bottom: 36, left: 72 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = points.flatMap((p) => [p.netWorthCents, p.investmentsCents, p.cashCents]);
  const minVal = Math.min(0, ...allVals);
  const maxVal = Math.max(100_00, ...allVals);
  const span = Math.max(100_00, maxVal - minVal);
  const paddedMax = maxVal + span * 0.08;
  const paddedMin = minVal < 0 ? minVal - span * 0.08 : 0;
  const range = paddedMax - paddedMin || 1;

  const xOf = (idx: number) => pad.left + (idx / (points.length - 1)) * plotW;
  const yOf = (val: number) => pad.top + plotH - ((val - paddedMin) / range) * plotH;

  const grid: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const val = paddedMin + (range * i) / 4;
    const y = yOf(val);
    grid.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="svg-grid" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${escapeAttr(formatMoney(val, currency, { compact: true }))}</text>`
    );
  }

  const nwPts = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.netWorthCents).toFixed(1)}`);
  const invPts = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.investmentsCents).toFixed(1)}`);
  const areaPath = `M ${xOf(0).toFixed(1)},${(pad.top + plotH).toFixed(1)} L ${nwPts.join(' L ')} L ${xOf(points.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;

  const labels = points
    .map((p, i) => {
      if (points.length > 9 && i % 2 !== 0 && i !== points.length - 1) return '';
      return `<text x="${xOf(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" class="svg-axis-label">${escapeAttr(p.label)}</text>`;
    })
    .join('');

  const dots = points
    .map((p, i) => {
      const tip = `${p.month} • Net Worth: ${formatMoney(p.netWorthCents, currency)} • Investments: ${formatMoney(p.investmentsCents, currency)} • Cash: ${formatMoney(p.cashCents, currency)}`;
      return `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(p.netWorthCents).toFixed(1)}" r="4" class="forecast-dot" data-tooltip="${escapeAttr(tip)}"><title>${escapeAttr(tip)}</title></circle>`;
    })
    .join('');

  return `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="12-Month Net Worth Forecast">
        <defs>
          <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-emerald)" stop-opacity="0.34" />
            <stop offset="100%" stop-color="var(--accent-emerald)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${grid.join('')}
        <path d="${areaPath}" fill="url(#nwGrad)" />
        <polyline points="${invPts.join(' ')}" fill="none" class="forecast-inv-line" />
        <polyline points="${nwPts.join(' ')}" fill="none" class="forecast-nw-line" />
        ${dots}
        ${labels}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Projected Net Worth</span>
        <span><i class="dot" style="background:var(--accent-violet)"></i>Investment Portfolio</span>
      </div>
    </div>
  `;
}

/**
 * 4. Debt Payoff Comparison Curve (Snowball vs Avalanche)
 */
export function renderDebtComparisonChart(
  comparison: DebtComparisonResult,
  currency: CurrencyCode
): string {
  const maxMonths = Math.max(
    comparison.snowball.schedule.length - 1,
    comparison.avalanche.schedule.length - 1
  );
  if (maxMonths <= 0) {
    return `<div class="chart-empty">Add a debt account to simulate Snowball vs Avalanche payoff trajectories.</div>`;
  }

  const width = 640;
  const height = 240;
  const pad = { top: 20, right: 24, bottom: 36, left: 72 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxDebt = Math.max(
    100_00,
    comparison.snowball.initialDebtCents,
    comparison.avalanche.initialDebtCents
  );

  const xOf = (m: number) => pad.left + (m / maxMonths) * plotW;
  const yOf = (val: number) => pad.top + plotH - (Math.max(0, val) / maxDebt) * plotH;

  const grid: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const val = (maxDebt * i) / 4;
    const y = yOf(val);
    grid.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="svg-grid" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${escapeAttr(formatMoney(val, currency, { compact: true }))}</text>`
    );
  }

  const snowPts = comparison.snowball.schedule.map(
    (s) => `${xOf(s.monthIndex).toFixed(1)},${yOf(s.totalRemainingCents).toFixed(1)}`
  );
  const avaPts = comparison.avalanche.schedule.map(
    (s) => `${xOf(s.monthIndex).toFixed(1)},${yOf(s.totalRemainingCents).toFixed(1)}`
  );

  const xTicks: string[] = [];
  const step = Math.max(1, Math.ceil(maxMonths / 6));
  for (let m = 0; m <= maxMonths; m += step) {
    xTicks.push(
      `<text x="${xOf(m).toFixed(1)}" y="${height - 10}" text-anchor="middle" class="svg-axis-label">Mo ${m}</text>`
    );
  }

  return `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="Debt Snowball vs Avalanche Comparison">
        ${grid.join('')}
        <polyline points="${snowPts.join(' ')}" fill="none" class="debt-snowball-line" />
        <polyline points="${avaPts.join(' ')}" fill="none" class="debt-avalanche-line" />
        ${xTicks.join('')}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-amber)"></i>Snowball (Smallest Balance First)</span>
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Avalanche (Highest APR First)</span>
      </div>
    </div>
  `;
}
