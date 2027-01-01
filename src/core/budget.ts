import type {
  CategoryEnvelope,
  Cents,
  EnvelopeStatus,
  EnvelopeSummary,
  MonthlyBudgetSnapshot,
  MonthlyCashFlowPoint,
  Transaction
} from '../types.js';
import { percentOf, sumCents, toSafeCents } from './money.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getCurrentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getMonthFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function shiftMonth(month: string, deltaMonths: number): string {
  const parts = month.split('-');
  const year = Number.parseInt(parts[0] || '2026', 10);
  const mon = Number.parseInt(parts[1] || '1', 10) - 1;
  const d = new Date(Date.UTC(year, mon + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(month: string, includeYear = false): string {
  const parts = month.split('-');
  const year = parts[0] || '';
  const monIdx = Math.max(0, Math.min(11, (Number.parseInt(parts[1] || '1', 10) || 1) - 1));
  const shortName = MONTH_NAMES[monIdx] || 'Jan';
  return includeYear ? `${shortName} ${year}` : shortName;
}

export function listRecentMonths(endMonth: string, count: number): string[] {
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    months.push(shiftMonth(endMonth, -i));
  }
  return months;
}

export function getEnvelopeBudgetForMonth(envelope: CategoryEnvelope, month: string): Cents {
  const override = envelope.monthlyOverrides?.[month];
  if (typeof override === 'number' && Number.isFinite(override)) {
    return toSafeCents(override);
  }
  return toSafeCents(envelope.monthlyBudgetCents);
}

/**
 * Compute cumulative rollover into `targetMonth` for a rollover-enabled envelope.
 * Scans all earlier months that have transactions (or explicit overrides) up to the month before targetMonth.
 */
export function computeEnvelopeRollover(
  envelope: CategoryEnvelope,
  transactions: readonly Transaction[],
  targetMonth: string
): Cents {
  if (!envelope.rollover) return 0;

  // Determine the earliest month present in transactions or overrides
  let earliestMonth: string | null = null;
  for (const tx of transactions) {
    const m = getMonthFromDate(tx.date);
    if (m < targetMonth && (!earliestMonth || m < earliestMonth)) {
      earliestMonth = m;
    }
  }
  if (envelope.monthlyOverrides) {
    for (const m of Object.keys(envelope.monthlyOverrides)) {
      if (m < targetMonth && (!earliestMonth || m < earliestMonth)) {
        earliestMonth = m;
      }
    }
  }

  if (!earliestMonth) return 0;

  // Index expenses by month for this envelope
  const spentByMonth = new Map<string, Cents>();
  for (const tx of transactions) {
    if (tx.type !== 'expense' || tx.categoryId !== envelope.id) continue;
    const m = getMonthFromDate(tx.date);
    if (m < targetMonth) {
      spentByMonth.set(m, toSafeCents((spentByMonth.get(m) ?? 0) + tx.amountCents));
    }
  }

  // Walk chronologically from earliestMonth up to targetMonth - 1
  let carryCents: Cents = 0;
  let cursor = earliestMonth;
  let guard = 0;
  while (cursor < targetMonth && guard < 120) {
    const budgeted = getEnvelopeBudgetForMonth(envelope, cursor);
    const spent = spentByMonth.get(cursor) ?? 0;
    carryCents = toSafeCents(carryCents + budgeted - spent);
    cursor = shiftMonth(cursor, 1);
    guard++;
  }

  return carryCents;
}

export function classifyEnvelopeStatus(spentCents: Cents, totalAvailablePoolCents: Cents): EnvelopeStatus {
  if (spentCents > totalAvailablePoolCents) return 'overspent';
  if (totalAvailablePoolCents > 0 && spentCents * 100 >= totalAvailablePoolCents * 80) {
    return 'warning';
  }
  return 'healthy';
}

export function computeMonthlyBudgetSnapshot(
  month: string,
  envelopes: readonly CategoryEnvelope[],
  transactions: readonly Transaction[]
): MonthlyBudgetSnapshot {
  const monthTxs = transactions.filter((t) => getMonthFromDate(t.date) === month);

  const incomeCents = sumCents(
    monthTxs.filter((t) => t.type === 'income').map((t) => t.amountCents)
  );
  const totalExpenseCents = sumCents(
    monthTxs.filter((t) => t.type === 'expense').map((t) => t.amountCents)
  );
  const netCashFlowCents = toSafeCents(incomeCents - totalExpenseCents);

  const spentByCategory = new Map<string, Cents>();
  for (const tx of monthTxs) {
    if (tx.type === 'expense') {
      spentByCategory.set(
        tx.categoryId,
        toSafeCents((spentByCategory.get(tx.categoryId) ?? 0) + tx.amountCents)
      );
    }
  }

  const envelopeSummaries: EnvelopeSummary[] = envelopes.map((envelope) => {
    const budgetedCents = getEnvelopeBudgetForMonth(envelope, month);
    const rolloverCents = computeEnvelopeRollover(envelope, transactions, month);
    const spentCents = spentByCategory.get(envelope.id) ?? 0;
    const poolCents = toSafeCents(budgetedCents + rolloverCents);
    const availableCents = toSafeCents(poolCents - spentCents);
    const utilizationPct = poolCents > 0
      ? percentOf(spentCents, poolCents)
      : spentCents > 0
        ? 100
        : 0;
    const status = classifyEnvelopeStatus(spentCents, poolCents);

    return {
      envelope,
      budgetedCents,
      rolloverCents,
      spentCents,
      availableCents,
      utilizationPct,
      status
    };
  });

  const totalBudgetedCents = sumCents(envelopeSummaries.map((s) => s.budgetedCents));
  const readyToAssignCents = toSafeCents(incomeCents - totalBudgetedCents);

  const essentialSpendCents = sumCents(
    envelopeSummaries
      .filter((s) => s.envelope.essential)
      .map((s) => Math.max(s.spentCents, s.budgetedCents))
  );

  const savingsRatePct =
    incomeCents > 0 ? Math.round((netCashFlowCents / incomeCents) * 1000) / 10 : 0;

  return {
    month,
    incomeCents,
    totalExpenseCents,
    netCashFlowCents,
    totalBudgetedCents,
    readyToAssignCents,
    envelopeSummaries,
    essentialSpendCents,
    savingsRatePct
  };
}

export function computeCashFlowSeries(
  transactions: readonly Transaction[],
  endMonth: string,
  monthCount = 6
): MonthlyCashFlowPoint[] {
  const months = listRecentMonths(endMonth, monthCount);
  const byMonth = new Map<string, { income: Cents; expense: Cents }>();

  for (const m of months) {
    byMonth.set(m, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const m = getMonthFromDate(tx.date);
    const bucket = byMonth.get(m);
    if (!bucket) continue;
    if (tx.type === 'income') {
      bucket.income = toSafeCents(bucket.income + tx.amountCents);
    } else {
      bucket.expense = toSafeCents(bucket.expense + tx.amountCents);
    }
  }

  return months.map((month) => {
    const bucket = byMonth.get(month) || { income: 0, expense: 0 };
    return {
      month,
      label: formatMonthLabel(month),
      incomeCents: bucket.income,
      expenseCents: bucket.expense,
      netCents: toSafeCents(bucket.income - bucket.expense)
    };
  });
}

export interface CategorySpendSlice {
  categoryId: string;
  name: string;
  color: string;
  spentCents: Cents;
  sharePct: number;
}

export function computeSpendingBreakdown(
  month: string,
  envelopes: readonly CategoryEnvelope[],
  transactions: readonly Transaction[]
): CategorySpendSlice[] {
  const envMap = new Map(envelopes.map((e) => [e.id, e]));
  const totals = new Map<string, Cents>();

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (getMonthFromDate(tx.date) !== month) continue;
    totals.set(tx.categoryId, toSafeCents((totals.get(tx.categoryId) ?? 0) + tx.amountCents));
  }

  const grandTotal = sumCents([...totals.values()]);
  if (grandTotal <= 0) return [];

  const slices: CategorySpendSlice[] = [];
  for (const [categoryId, spentCents] of totals.entries()) {
    if (spentCents <= 0) continue;
    const env = envMap.get(categoryId);
    slices.push({
      categoryId,
      name: env?.name ?? 'Uncategorized',
      color: env?.color ?? '#64748b',
      spentCents,
      sharePct: percentOf(spentCents, grandTotal)
    });
  }

  return slices.sort((a, b) => b.spentCents - a.spentCents);
}
