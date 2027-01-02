import type {
  CurrencyCode,
  DebtComparisonResult,
  FireProjectionResult,
  ForecastMonthPoint,
  MonthlyCashFlowPoint
} from '../types.js';
import type { CategorySpendSlice } from '../core/budget.js';
import { formatMonthLabel } from '../core/budget.js';
import { formatAxisMoney, formatMoney } from '../core/money.js';

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

interface AxisScale {
  min: number;
  max: number;
  ticks: number[];
}

/**
 * Compute clean, round tick values (in integer cents) for Cartesian SVG chart Y-axes.
 * Guarantees uniform intervals like $0, $250, $500, $750, $1k or $0, $5k, $10k, $15k, $20k.
 */
function computeNiceAxisScale(rawMin: number, rawMax: number, intervals = 4): AxisScale {
  const safeMin = Math.min(0, Number.isFinite(rawMin) ? rawMin : 0);
  const safeMax = Math.max(100_00, Number.isFinite(rawMax) ? rawMax : 100_00);
  const span = Math.max(100_00, safeMax - safeMin);

  // Compute nice step in whole currency units (dollars), then convert back to cents
  const rawStepUnits = span / 100 / intervals;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(1, rawStepUnits))));
  const normalized = rawStepUnits / magnitude;

  let niceFactor = 10;
  if (normalized <= 1) niceFactor = 1;
  else if (normalized <= 2) niceFactor = 2;
  else if (normalized <= 2.5) niceFactor = 2.5;
  else if (normalized <= 5) niceFactor = 5;

  const stepCents = Math.max(25_00, Math.round(niceFactor * magnitude * 100));
  const niceMin = safeMin < 0 ? Math.floor(safeMin / stepCents) * stepCents : 0;
  const niceMax = Math.max(niceMin + stepCents * intervals, Math.ceil(safeMax / stepCents) * stepCents);

  const ticks: number[] = [];
  const totalSteps = Math.round((niceMax - niceMin) / stepCents);
  const stride = totalSteps > 6 ? 2 : 1;
  for (let i = 0; i <= totalSteps; i += stride) {
    ticks.push(niceMin + i * stepCents);
  }
  if (ticks[ticks.length - 1] !== niceMax) {
    ticks.push(niceMax);
  }

  return { min: niceMin, max: niceMax, ticks };
}

/**
 * 1. Monthly Cash-Flow Bar Chart (Income vs Expense bars + Net Savings trend line)
 */
export function renderCashFlowBarChart(
  points: readonly MonthlyCashFlowPoint[],
  currency: CurrencyCode
): string {
  const hasActivity = points.some((p) => p.incomeCents > 0 || p.expenseCents > 0);
  if (points.length === 0 || !hasActivity) {
    return `<div class="chart-empty">Add income or expenses to visualize your 6-month cash-flow trend.</div>`;
  }

  const width = 620;
  const height = 252;
  const pad = { top: 22, right: 20, bottom: 38, left: 60 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    100_00,
    ...points.map((p) => Math.max(p.incomeCents, p.expenseCents, Math.abs(p.netCents)))
  );
  const scale = computeNiceAxisScale(0, maxVal, 4);
  const range = scale.max - scale.min || 1;

  const yOf = (cents: number) => pad.top + plotH - ((Math.max(scale.min, cents) - scale.min) / range) * plotH;

  // Gridlines
  const gridLines: string[] = [];
  for (const val of scale.ticks) {
    const y = yOf(val);
    gridLines.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="${val === 0 ? 'svg-axis-base' : 'svg-grid'}" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${escapeAttr(formatAxisMoney(val, currency))}</text>`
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
    const incH = Math.max(p.incomeCents > 0 ? 2 : 0, pad.top + plotH - incY);
    const expY = yOf(p.expenseCents);
    const expH = Math.max(p.expenseCents > 0 ? 2 : 0, pad.top + plotH - expY);
    const netY = yOf(Math.max(0, p.netCents));

    const tooltip = `${p.label} · Income: ${formatMoney(p.incomeCents, currency)} · Expense: ${formatMoney(p.expenseCents, currency)} · Net: ${formatMoney(p.netCents, currency, { signed: true })}`;

    bars.push(
      `<g class="chart-bar-group" data-tooltip="${escapeAttr(tooltip)}">`,
      `<rect x="${(cx - barW - 2.5).toFixed(1)}" y="${incY.toFixed(1)}" width="${barW.toFixed(1)}" height="${incH.toFixed(1)}" rx="4" class="bar-income"><title>${escapeAttr(tooltip)}</title></rect>`,
      `<rect x="${(cx + 2.5).toFixed(1)}" y="${expY.toFixed(1)}" width="${barW.toFixed(1)}" height="${expH.toFixed(1)}" rx="4" class="bar-expense"><title>${escapeAttr(tooltip)}</title></rect>`,
      `<text x="${cx.toFixed(1)}" y="${height - 12}" text-anchor="middle" class="svg-axis-label">${escapeAttr(p.label)}</text>`,
      `</g>`
    );

    netCoords.push(`${cx.toFixed(1)},${netY.toFixed(1)}`);
    netDots.push(
      `<circle cx="${cx.toFixed(1)}" cy="${netY.toFixed(1)}" r="4.2" class="net-dot" data-tooltip="${escapeAttr(tooltip)}"><title>${escapeAttr(tooltip)}</title></circle>`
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
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-center-value tabular">${escapeAttr(totalCents >= 10_000_00 ? formatAxisMoney(totalCents, currency) : formatMoney(totalCents, currency))}</text>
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

  const allVals = points.flatMap((p) => [p.netWorthCents, p.investmentsCents, p.cashCents]);
  const hasAnyBalance = allVals.some((v) => v !== 0);
  if (!hasAnyBalance) {
    return `<div class="chart-empty">Enter your current cash, investments, or monthly income to project your 12-month net worth.</div>`;
  }

  const width = 660;
  const height = 262;
  const pad = { top: 22, right: 24, bottom: 36, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const rawMin = Math.min(0, ...allVals);
  const rawMax = Math.max(100_00, ...allVals);
  const scale = computeNiceAxisScale(rawMin, rawMax, 4);
  const range = scale.max - scale.min || 1;

  const xOf = (idx: number) => pad.left + (idx / (points.length - 1)) * plotW;
  const yOf = (val: number) => pad.top + plotH - ((val - scale.min) / range) * plotH;

  const grid: string[] = [];
  for (const val of scale.ticks) {
    const y = yOf(val);
    grid.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="${val === 0 ? 'svg-axis-base' : 'svg-grid'}" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${escapeAttr(formatAxisMoney(val, currency))}</text>`
    );
  }

  const nwPts = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.netWorthCents).toFixed(1)}`);
  const invPts = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.investmentsCents).toFixed(1)}`);
  const baselineY = yOf(0).toFixed(1);
  const areaPath = `M ${xOf(0).toFixed(1)},${baselineY} L ${nwPts.join(' L ')} L ${xOf(points.length - 1).toFixed(1)},${baselineY} Z`;

  const labels = points
    .map((p, i) => {
      if (points.length > 9 && i % 2 !== 0 && i !== points.length - 1) return '';
      return `<text x="${xOf(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" class="svg-axis-label">${escapeAttr(p.label)}</text>`;
    })
    .join('');

  const dots = points
    .map((p, i) => {
      const tip = `${p.month} · Net Worth: ${formatMoney(p.netWorthCents, currency)} · Investments: ${formatMoney(p.investmentsCents, currency)} · Cash: ${formatMoney(p.cashCents, currency)}`;
      return `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(p.netWorthCents).toFixed(1)}" r="4" class="forecast-dot" data-tooltip="${escapeAttr(tip)}"><title>${escapeAttr(tip)}</title></circle>`;
    })
    .join('');

  return `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="12-Month Net Worth Forecast">
        <defs>
          <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-emerald)" stop-opacity="0.32" />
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
 * Renders shaded divergence zone, distinct dashed amber Snowball with ring markers,
 * solid emerald Avalanche with filled markers, and payoff milestone callouts.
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

  const width = 660;
  const height = 272;
  const pad = { top: 28, right: 28, bottom: 42, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxDebt = Math.max(
    100_00,
    comparison.snowball.initialDebtCents,
    comparison.avalanche.initialDebtCents
  );
  const scale = computeNiceAxisScale(0, maxDebt, 4);
  const range = scale.max - scale.min || 1;

  const xOf = (m: number) => pad.left + (m / maxMonths) * plotW;
  const yOf = (val: number) => pad.top + plotH - ((Math.max(0, val) - scale.min) / range) * plotH;

  const grid: string[] = [];
  for (const val of scale.ticks) {
    const y = yOf(val);
    grid.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="${val === 0 ? 'svg-axis-base' : 'svg-grid'}" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${escapeAttr(formatAxisMoney(val, currency))}</text>`
    );
  }

  const getBal = (sched: DebtComparisonResult['snowball']['schedule'], m: number): number => {
    if (m < sched.length) return sched[m]!.totalRemainingCents;
    return 0;
  };

  // Build shaded gap polygon between Snowball and Avalanche curves
  const upperCoords: string[] = [];
  const lowerCoords: string[] = [];
  let maxGapCents = 0;
  let maxGapMonth = 0;

  for (let m = 0; m <= maxMonths; m++) {
    const sBal = getBal(comparison.snowball.schedule, m);
    const aBal = getBal(comparison.avalanche.schedule, m);
    upperCoords.push(`${xOf(m).toFixed(1)},${yOf(sBal).toFixed(1)}`);
    lowerCoords.unshift(`${xOf(m).toFixed(1)},${yOf(aBal).toFixed(1)}`);
    const diff = sBal - aBal;
    if (diff > maxGapCents) {
      maxGapCents = diff;
      maxGapMonth = m;
    }
  }
  const gapPolygon =
    maxGapCents > 0
      ? `<polygon points="${[...upperCoords, ...lowerCoords].join(' ')}" class="debt-gap-fill" />`
      : '';

  const snowPts = comparison.snowball.schedule.map(
    (s) => `${xOf(s.monthIndex).toFixed(1)},${yOf(s.totalRemainingCents).toFixed(1)}`
  );
  const avaPts = comparison.avalanche.schedule.map(
    (s) => `${xOf(s.monthIndex).toFixed(1)},${yOf(s.totalRemainingCents).toFixed(1)}`
  );

  // Subtle visual offset (+1.2px on snowball when identical at month 0) is avoided; instead use distinct stroke widths, dash pattern, and ringed markers
  const markerStep = Math.max(1, Math.ceil(maxMonths / 7));
  const markers: string[] = [];
  for (let m = 0; m <= maxMonths; m++) {
    const isEndpoint =
      m === 0 ||
      m === comparison.avalanche.monthsToPayoff ||
      m === comparison.snowball.monthsToPayoff ||
      m === maxGapMonth;
    if (m % markerStep !== 0 && !isEndpoint) continue;

    const sBal = getBal(comparison.snowball.schedule, m);
    const aBal = getBal(comparison.avalanche.schedule, m);
    const gap = sBal - aBal;
    const tip = `Month ${m} · Avalanche: ${formatMoney(aBal, currency)} · Snowball: ${formatMoney(sBal, currency)}${gap > 0 ? ` · Avalanche ahead by ${formatMoney(gap, currency)}` : ''}`;

    if (m < comparison.snowball.schedule.length) {
      markers.push(
        `<circle cx="${xOf(m).toFixed(1)}" cy="${yOf(sBal).toFixed(1)}" r="4.2" class="debt-snowball-dot" data-tooltip="${escapeAttr(tip)}"><title>${escapeAttr(tip)}</title></circle>`
      );
    }
    if (m < comparison.avalanche.schedule.length) {
      markers.push(
        `<circle cx="${xOf(m).toFixed(1)}" cy="${yOf(aBal).toFixed(1)}" r="3.8" class="debt-avalanche-dot" data-tooltip="${escapeAttr(tip)}"><title>${escapeAttr(tip)}</title></circle>`
      );
    }
  }

  // Callout annotation at peak balance gap or payoff finish when Avalanche beats Snowball
  let calloutSvg = '';
  if (comparison.interestSavedWithAvalancheCents > 0 && maxGapMonth > 0) {
    const gx = xOf(maxGapMonth);
    const sy = yOf(getBal(comparison.snowball.schedule, maxGapMonth));
    const ay = yOf(getBal(comparison.avalanche.schedule, maxGapMonth));
    const avaEndX = xOf(comparison.avalanche.monthsToPayoff);
    const snowEndX = xOf(comparison.snowball.monthsToPayoff);
    const baseY = yOf(0);

    calloutSvg += `
      <line x1="${gx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${ay.toFixed(1)}" class="debt-gap-guide" />
    `;

    if (comparison.monthsSavedWithAvalanche > 0) {
      const labelX = Math.max(pad.left + 68, Math.min(width - pad.right - 68, avaEndX));
      calloutSvg += `
        <line x1="${avaEndX.toFixed(1)}" y1="${(baseY - 26).toFixed(1)}" x2="${avaEndX.toFixed(1)}" y2="${baseY.toFixed(1)}" class="debt-payoff-stem" />
        <rect x="${(labelX - 64).toFixed(1)}" y="${(baseY - 46).toFixed(1)}" width="128" height="20" rx="6" class="debt-callout-pill" />
        <text x="${labelX.toFixed(1)}" y="${(baseY - 32.5).toFixed(1)}" text-anchor="middle" class="debt-callout-text">Avalanche done Mo ${comparison.avalanche.monthsToPayoff}</text>
      `;
      if (snowEndX - avaEndX > 10) {
        calloutSvg += `
          <circle cx="${snowEndX.toFixed(1)}" cy="${baseY.toFixed(1)}" r="5" class="debt-snowball-dot" />
        `;
      }
    }
  }

  const xTicks: string[] = [];
  const step = Math.max(1, Math.ceil(maxMonths / 6));
  for (let m = 0; m <= maxMonths; m += step) {
    xTicks.push(
      `<text x="${xOf(m).toFixed(1)}" y="${height - 12}" text-anchor="middle" class="svg-axis-label">Mo ${m}</text>`
    );
  }
  if (maxMonths % step !== 0 && maxMonths - Math.floor(maxMonths / step) * step >= step * 0.5) {
    xTicks.push(
      `<text x="${xOf(maxMonths).toFixed(1)}" y="${height - 12}" text-anchor="middle" class="svg-axis-label">Mo ${maxMonths}</text>`
    );
  }

  return `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="Debt Snowball vs Avalanche Comparison">
        ${grid.join('')}
        ${gapPolygon}
        <polyline points="${snowPts.join(' ')}" fill="none" class="debt-snowball-line" />
        <polyline points="${avaPts.join(' ')}" fill="none" class="debt-avalanche-line" />
        ${calloutSvg}
        ${markers.join('')}
        ${xTicks.join('')}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-swatch swatch-avalanche"></i>Avalanche (Highest APR First — Solid Emerald)</span>
        <span><i class="legend-swatch swatch-snowball"></i>Snowball (Smallest Balance First — Dashed Amber)</span>
      </div>
    </div>
  `;
}

/**
 * 5. v2.0 FIRE / Net-Worth Projection & Milestone SVG Chart (1-30 Years)
 * Plots Real (inflation-adjusted) Net Worth, Nominal Net Worth, FI Target line,
 * and pinned Milestone markers ($100k, $250k, $500k, FI Target).
 */
export function renderFireProjectionChart(
  projection: FireProjectionResult,
  currency: CurrencyCode
): string {
  const pts = projection.yearlyPoints;
  if (pts.length < 2) {
    return `<div class="chart-empty">Configure income or balances to simulate your 1-30 year FIRE trajectory.</div>`;
  }

  const allVals = pts.flatMap((p) => [
    p.realNetWorthCents,
    p.nominalNetWorthCents,
    p.fiTargetCents > 0 ? p.fiTargetCents : 0
  ]);
  const hasActivity =
    allVals.some((v) => v !== 0) || projection.monthlySavingsCents > 0;
  if (!hasActivity) {
    return `<div class="chart-empty">Add income, cash, or investment balances (or load the sample budget) to project your FIRE &amp; Coast-FIRE net-worth trajectory.</div>`;
  }

  const width = 720;
  const height = 296;
  const pad = { top: 32, right: 28, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const rawMin = Math.min(0, ...pts.map((p) => Math.min(p.realNetWorthCents, p.nominalNetWorthCents)));
  const maxCurve = Math.max(
    100_000_00,
    ...pts.map((p) => Math.max(p.realNetWorthCents, p.nominalNetWorthCents))
  );
  // Keep FI target visible if within 2.5x of max curve so the chart doesn't flatten
  const fiCap =
    projection.fiTargetCents > 0 && projection.fiTargetCents <= maxCurve * 2.5
      ? projection.fiTargetCents
      : 0;
  const rawMax = Math.max(maxCurve, fiCap);

  const scale = computeNiceAxisScale(rawMin, rawMax, 4);
  const range = scale.max - scale.min || 1;
  const totalYears = Math.max(1, projection.horizonYears);

  const xOfYear = (yearFloat: number) =>
    pad.left + (Math.max(0, Math.min(totalYears, yearFloat)) / totalYears) * plotW;
  const yOf = (val: number) =>
    pad.top + plotH - ((Math.max(scale.min, Math.min(scale.max, val)) - scale.min) / range) * plotH;

  const grid: string[] = [];
  for (const val of scale.ticks) {
    const y = yOf(val);
    grid.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="${val === 0 ? 'svg-axis-base' : 'svg-grid'}" />`,
      `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${escapeAttr(formatAxisMoney(val, currency))}</text>`
    );
  }

  const realCoords = pts.map(
    (p) => `${xOfYear(p.yearIndex).toFixed(1)},${yOf(p.realNetWorthCents).toFixed(1)}`
  );
  const nomCoords = pts.map(
    (p) => `${xOfYear(p.yearIndex).toFixed(1)},${yOf(p.nominalNetWorthCents).toFixed(1)}`
  );
  const baseY = yOf(0).toFixed(1);
  const areaPath = `M ${xOfYear(0).toFixed(1)},${baseY} L ${realCoords.join(' L ')} L ${xOfYear(totalYears).toFixed(1)},${baseY} Z`;

  // FI Target reference line
  let fiLineSvg = '';
  if (projection.fiTargetCents > 0 && projection.fiTargetCents <= scale.max) {
    const fiY = yOf(projection.fiTargetCents);
    const fiLabel = `FI Target ${formatAxisMoney(projection.fiTargetCents, currency)}`;
    const pillW = Math.max(106, fiLabel.length * 6.5 + 18);
    fiLineSvg = `
      <line x1="${pad.left}" y1="${fiY.toFixed(1)}" x2="${width - pad.right}" y2="${fiY.toFixed(1)}" class="fire-target-line" />
      <rect x="${(width - pad.right - pillW).toFixed(1)}" y="${(fiY - 22).toFixed(1)}" width="${pillW.toFixed(1)}" height="18" rx="6" class="fire-target-pill" />
      <text x="${(width - pad.right - pillW / 2).toFixed(1)}" y="${(fiY - 9.5).toFixed(1)}" text-anchor="middle" class="fire-target-text">${escapeAttr(fiLabel)}</text>
    `;
  }

  // Milestone markers ($100k, $250k, $500k, FI Target)
  const milestoneSvgs: string[] = [];
  const placedLabels: Array<{ x: number; y: number }> = [];
  for (const ms of projection.milestones) {
    if (!ms.reached || ms.monthIndex === null || ms.monthIndex > totalYears * 12) continue;
    const yrFloat = ms.monthIndex / 12;
    const mx = xOfYear(yrFloat);
    const my = yOf(ms.targetCents);
    const isFi = ms.id === 'ms_fi';

    // De-conflict label vertical offset if close to previous milestone pill
    let labelY = my - 15;
    if (placedLabels.some((p) => Math.abs(p.x - mx) < 58 && Math.abs(p.y - labelY) < 20)) {
      labelY = my + 22;
    }
    labelY = Math.max(pad.top + 8, Math.min(pad.top + plotH - 6, labelY));
    placedLabels.push({ x: mx, y: labelY });

    const tip = `${ms.label} reached in ${ms.date ? formatMonthLabel(ms.date, true) : `Yr ${yrFloat.toFixed(1)}`} (Year ${yrFloat.toFixed(1)} · ${formatMoney(ms.targetCents, currency)} real)`;
    const tagText = isFi ? `FI (${ms.date ? formatMonthLabel(ms.date, true) : ''})` : ms.label;
    const tagW = Math.max(46, tagText.length * 6.4 + 12);
    const clampedX = Math.max(pad.left + tagW / 2, Math.min(width - pad.right - tagW / 2, mx));

    milestoneSvgs.push(`
      <g class="fire-milestone" data-tooltip="${escapeAttr(tip)}">
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${isFi ? 6 : 4.8}" class="${isFi ? 'fire-ms-dot-fi' : 'fire-ms-dot'}"><title>${escapeAttr(tip)}</title></circle>
        <rect x="${(clampedX - tagW / 2).toFixed(1)}" y="${(labelY - 11).toFixed(1)}" width="${tagW.toFixed(1)}" height="16" rx="5" class="${isFi ? 'fire-ms-pill-fi' : 'fire-ms-pill'}" />
        <text x="${clampedX.toFixed(1)}" y="${(labelY + 0.5).toFixed(1)}" text-anchor="middle" class="${isFi ? 'fire-ms-text-fi' : 'fire-ms-text'}">${escapeAttr(tagText)}</text>
      </g>
    `);
  }

  // Year dots for hover inspection
  const dotStep = totalYears > 15 ? 2 : 1;
  const dots = pts
    .filter((p) => p.yearIndex % dotStep === 0 || p.yearIndex === totalYears)
    .map((p) => {
      const tip = `${p.label} (${formatMonthLabel(p.month, true)}) · Real NW: ${formatMoney(p.realNetWorthCents, currency)} · Nominal NW: ${formatMoney(p.nominalNetWorthCents, currency)}`;
      return `<circle cx="${xOfYear(p.yearIndex).toFixed(1)}" cy="${yOf(p.realNetWorthCents).toFixed(1)}" r="3.4" class="forecast-dot" data-tooltip="${escapeAttr(tip)}"><title>${escapeAttr(tip)}</title></circle>`;
    })
    .join('');

  // X-axis labels
  const xStep = Math.max(1, Math.ceil(totalYears / 6));
  const xLabels: string[] = [];
  for (let y = 0; y <= totalYears; y += xStep) {
    xLabels.push(
      `<text x="${xOfYear(y).toFixed(1)}" y="${height - 10}" text-anchor="middle" class="svg-axis-label">${y === 0 ? 'Now' : `Yr ${y}`}</text>`
    );
  }
  if (totalYears % xStep !== 0 && totalYears - Math.floor(totalYears / xStep) * xStep >= xStep * 0.5) {
    xLabels.push(
      `<text x="${xOfYear(totalYears).toFixed(1)}" y="${height - 10}" text-anchor="middle" class="svg-axis-label">Yr ${totalYears}</text>`
    );
  }

  return `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="FIRE and Net Worth Trajectory">
        <defs>
          <linearGradient id="fireNwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-emerald)" stop-opacity="0.34" />
            <stop offset="100%" stop-color="var(--accent-emerald)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${grid.join('')}
        ${fiLineSvg}
        <path d="${areaPath}" fill="url(#fireNwGrad)" />
        <polyline points="${nomCoords.join(' ')}" fill="none" class="fire-nominal-line" />
        <polyline points="${realCoords.join(' ')}" fill="none" class="forecast-nw-line" />
        ${dots}
        ${milestoneSvgs.join('')}
        ${xLabels.join('')}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Real Net Worth (Inflation-Adjusted)</span>
        <span><i class="dot" style="background:var(--accent-cyan)"></i>Nominal Net Worth</span>
        <span><i class="legend-swatch swatch-fire"></i>FI Target (${projection.safeWithdrawalRatePct.toFixed(1)}% SWR)</span>
      </div>
    </div>
  `;
}
