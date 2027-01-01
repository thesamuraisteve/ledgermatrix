import type { RecurringTemplate, Transaction } from '../types.js';

export interface PostRecurringResult {
  createdTransactions: Transaction[];
  updatedTemplates: RecurringTemplate[];
  skippedCount: number;
}

/**
 * Post all active recurring templates that have not yet been posted for `month` (YYYY-MM).
 * Idempotent per template + month: calling twice in the same month creates 0 duplicates.
 */
export function postRecurringForMonth(
  templates: readonly RecurringTemplate[],
  month: string
): PostRecurringResult {
  const createdTransactions: Transaction[] = [];
  let skippedCount = 0;

  const updatedTemplates: RecurringTemplate[] = templates.map((tpl) => {
    if (!tpl.active) {
      skippedCount++;
      return tpl;
    }
    if (tpl.postedMonths.includes(month)) {
      skippedCount++;
      return tpl;
    }

    const day = String(Math.max(1, Math.min(28, Math.round(tpl.dayOfMonth)))).padStart(2, '0');
    const date = `${month}-${day}`;

    createdTransactions.push({
      id: `tx_rec_${tpl.id}_${month}_${Math.random().toString(36).slice(2, 6)}`,
      date,
      description: tpl.name,
      amountCents: tpl.amountCents,
      type: tpl.type,
      categoryId: tpl.type === 'income' ? 'income' : tpl.categoryId,
      tags: [...tpl.tags, 'recurring'].filter((v, idx, arr) => arr.indexOf(v) === idx),
      recurringTemplateId: tpl.id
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
  return templates.filter((t) => t.active && !t.postedMonths.includes(month)).length;
}
