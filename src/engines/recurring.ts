import type { Cents, RecurringCadence, RecurringTemplate, Transaction } from '../types.js';
import { sumCents, toSafeCents } from '../core/money.js';

export interface PostRecurringResult {
  createdTransactions: Transaction[];
  updatedTemplates: RecurringTemplate[];
  skippedCount: number;
}

export interface UpcomingBillEvent {
  templateId: string;
  name: string;
  date: string;
  dayOfMonth: number;
  amountCents: Cents;
  type: RecurringTemplate['type'];
  categoryId: string;
  accountId?: string;
  cadence: RecurringCadence;
  isSubscription: boolean;
  flaggedUnused: boolean;
  posted: boolean;
}

export interface SubscriptionRadarSummary {
  activeBillCount: number;
  subscriptionCount: number;
  totalAnnualBurnCents: Cents;
  monthlyEquivalentBurnCents: Cents;
  subscriptionAnnualBurnCents: Cents;
  subscriptionMonthlyBurnCents: Cents;
  unusedCount: number;
  unusedMonthlySavingsCents: Cents;
  unusedAnnualSavingsCents: Cents;
  /** 10-year compounded value of investing unused subscription savings at 7% annual return */
  unusedTenYearInvestedCents: Cents;
  dueUnpostedCount: number;
  dueUnpostedTotalCents: Cents;
  upcomingEvents: UpcomingBillEvent[];
}

export function normalizeCadence(cadence?: RecurringCadence): RecurringCadence {
  if (cadence === 'biweekly' || cadence === 'annual') return cadence;
  return 'monthly';
}

/**
 * Compute exact annualized amount in cents for a recurring bill/subscription.
 * - monthly: 12x
 * - biweekly: 26x
 * - annual: 1x
 */
export function computeAnnualizedCents(template: Pick<RecurringTemplate, 'amountCents' | 'cadence'>): Cents {
  const amt = Math.max(0, toSafeCents(template.amountCents));
  const cadence = normalizeCadence(template.cadence);
  if (cadence === 'biweekly') return toSafeCents(amt * 26);
  if (cadence === 'annual') return amt;
  return toSafeCents(amt * 12);
}

/**
 * Compute monthly-equivalent burn in cents for budgeting comparisons.
 */
export function computeMonthlyEquivalentCents(
  template: Pick<RecurringTemplate, 'amountCents' | 'cadence'>
): Cents {
  const annual = computeAnnualizedCents(template);
  return toSafeCents(annual / 12);
}

/**
 * Determine which day(s) of `month` (YYYY-MM) a template is due.
 * - monthly: [dayOfMonth]
 * - biweekly: [day, day + 14] when day <= 14, else [day] (clamped 1..28)
 * - annual: [dayOfMonth] only when month number matches `annualMonth` (defaults to 1 / January)
 */
export function getScheduledDaysInMonth(template: RecurringTemplate, month: string): number[] {
  const day = Math.max(1, Math.min(28, Math.round(template.dayOfMonth || 1)));
  const cadence = normalizeCadence(template.cadence);
  const monthNum = Number.parseInt(month.split('-')[1] || '1', 10) || 1;

  if (cadence === 'annual') {
    const targetMonth = Math.max(1, Math.min(12, Math.round(template.annualMonth ?? 1)));
    return monthNum === targetMonth ? [day] : [];
  }

  if (cadence === 'biweekly') {
    return day <= 14 ? [day, day + 14] : [day];
  }

  return [day];
}

export function isTemplateDueInMonth(template: RecurringTemplate, month: string): boolean {
  return template.active && getScheduledDaysInMonth(template, month).length > 0;
}

export function isSubscriptionTemplate(template: RecurringTemplate): boolean {
  if (template.type !== 'expense') return false;
  if (template.isSubscription) return true;
  return template.tags.some((t) => {
    const low = t.toLowerCase();
    return low.includes('sub') || low.includes('stream') || low.includes('cloud') || low.includes('saas');
  });
}

/**
 * Post all active recurring templates due in `month` (YYYY-MM) that have not yet been posted.
 * Idempotent per template + month: calling twice in the same month creates 0 duplicates.
 */
export function postRecurringForMonth(
  templates: readonly RecurringTemplate[],
  month: string
): PostRecurringResult {
  const createdTransactions: Transaction[] = [];
  let skippedCount = 0;

  const updatedTemplates: RecurringTemplate[] = templates.map((tpl) => {
    if (!tpl.active || tpl.postedMonths.includes(month)) {
      skippedCount++;
      return tpl;
    }

    const days = getScheduledDaysInMonth(tpl, month);
    if (days.length === 0) {
      skippedCount++;
      return tpl;
    }

    const cadence = normalizeCadence(tpl.cadence);
    days.forEach((d, idx) => {
      const dayStr = String(d).padStart(2, '0');
      const date = `${month}-${dayStr}`;
      const suffix = cadence === 'biweekly' && days.length > 1 ? ` (${idx + 1}/${days.length})` : '';

      createdTransactions.push({
        id: `tx_rec_${tpl.id}_${month}_${d}_${Math.random().toString(36).slice(2, 6)}`,
        date,
        description: `${tpl.name}${suffix}`,
        amountCents: tpl.amountCents,
        type: tpl.type,
        categoryId: tpl.type === 'income' ? 'income' : tpl.categoryId,
        accountId: tpl.accountId,
        tags: [...tpl.tags, 'recurring'].filter((v, i, arr) => arr.indexOf(v) === i),
        recurringTemplateId: tpl.id
      });
    });

    return {
      ...tpl,
      postedMonths: [...tpl.postedMonths, month]
    };
  });

  return {
    createdTransactions,
    updatedTemplates,
    skippedCount
  };
}

export function countUnpostedRecurring(
  templates: readonly RecurringTemplate[],
  month: string
): number {
  return templates.filter((t) => isTemplateDueInMonth(t, month) && !t.postedMonths.includes(month)).length;
}

/**
 * Compute full Subscription Radar metrics, annualized burn, upcoming due-date calendar strip,
 * and unused-subscription savings estimator.
 */
export function computeSubscriptionRadar(
  templates: readonly RecurringTemplate[],
  month: string,
  expectedAnnualReturnPct = 7
): SubscriptionRadarSummary {
  const activeExpenses = templates.filter((t) => t.active && t.type === 'expense');
  const subscriptions = activeExpenses.filter((t) => isSubscriptionTemplate(t));
  const unused = activeExpenses.filter((t) => t.flaggedUnused === true);

  const totalAnnualBurnCents = sumCents(activeExpenses.map((t) => computeAnnualizedCents(t)));
  const monthlyEquivalentBurnCents = toSafeCents(totalAnnualBurnCents / 12);

  const subscriptionAnnualBurnCents = sumCents(subscriptions.map((t) => computeAnnualizedCents(t)));
  const subscriptionMonthlyBurnCents = toSafeCents(subscriptionAnnualBurnCents / 12);

  const unusedAnnualSavingsCents = sumCents(unused.map((t) => computeAnnualizedCents(t)));
  const unusedMonthlySavingsCents = toSafeCents(unusedAnnualSavingsCents / 12);

  // Compound monthly unused subscription savings over 10 years (120 months)
  const monthlyRate = Math.max(0, expectedAnnualReturnPct) / 100 / 12;
  let unusedTenYearInvestedCents = 0;
  if (unusedMonthlySavingsCents > 0) {
    if (monthlyRate === 0) {
      unusedTenYearInvestedCents = toSafeCents(unusedMonthlySavingsCents * 120);
    } else {
      const factor = (Math.pow(1 + monthlyRate, 120) - 1) / monthlyRate;
      unusedTenYearInvestedCents = toSafeCents(unusedMonthlySavingsCents * factor);
    }
  }

  const upcomingEvents: UpcomingBillEvent[] = [];
  let dueUnpostedCount = 0;
  let dueUnpostedTotalCents = 0;

  for (const tpl of templates) {
    if (!tpl.active) continue;
    const days = getScheduledDaysInMonth(tpl, month);
    if (days.length === 0) continue;
    const posted = tpl.postedMonths.includes(month);
    const cadence = normalizeCadence(tpl.cadence);
    const isSub = isSubscriptionTemplate(tpl);

    if (!posted) {
      dueUnpostedCount++;
      if (tpl.type === 'expense') {
        dueUnpostedTotalCents = toSafeCents(dueUnpostedTotalCents + tpl.amountCents * days.length);
      }
    }

    for (const d of days) {
      upcomingEvents.push({
        templateId: tpl.id,
        name: tpl.name,
        date: `${month}-${String(d).padStart(2, '0')}`,
        dayOfMonth: d,
        amountCents: tpl.amountCents,
        type: tpl.type,
        categoryId: tpl.categoryId,
        accountId: tpl.accountId,
        cadence,
        isSubscription: isSub,
        flaggedUnused: tpl.flaggedUnused === true,
        posted
      });
    }
  }

  upcomingEvents.sort((a, b) => a.dayOfMonth - b.dayOfMonth || b.amountCents - a.amountCents);

  return {
    activeBillCount: activeExpenses.length,
    subscriptionCount: subscriptions.length,
    totalAnnualBurnCents,
    monthlyEquivalentBurnCents,
    subscriptionAnnualBurnCents,
    subscriptionMonthlyBurnCents,
    unusedCount: unused.length,
    unusedMonthlySavingsCents,
    unusedAnnualSavingsCents,
    unusedTenYearInvestedCents,
    dueUnpostedCount,
    dueUnpostedTotalCents,
    upcomingEvents
  };
}
