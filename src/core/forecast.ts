import type {
  Cents,
  DebtAccount,
  EmergencyRunwayMetrics,
  ForecastAssumptions,
  ForecastMonthPoint,
  SavingsGoal
} from '../types.js';
import { formatMonthLabel, shiftMonth } from './budget.js';
import { computeMonthlyInterestCents } from './debt.js';
import { computeMonthlyRateCents, percentOf, sumCents, toSafeCents } from './money.js';

export interface ForecastInput {
  startMonth: string;
  monthlyIncomeCents: Cents;
  assumptions: ForecastAssumptions;
  debts: readonly DebtAccount[];
  extraDebtPaymentCents: Cents;
  horizonMonths?: number;
}

/**
 * Project net worth, cash runway, investment compounding, and cascading avalanche debt reduction over N months.
 */
export function computeNetWorthForecast(input: ForecastInput): ForecastMonthPoint[] {
  const horizon = Math.max(1, Math.min(60, input.horizonMonths ?? 12));
  const { assumptions, monthlyIncomeCents, startMonth } = input;

  let cashCents = toSafeCents(assumptions.liquidCashCents);
  let investmentsCents = toSafeCents(assumptions.investmentBalanceCents);

  const debtBalances = input.debts.map((d) => ({
    balance: Math.max(0, toSafeCents(d.balanceCents)),
    apr: Math.max(0, d.apr),
    minPay: Math.max(0, toSafeCents(d.minPaymentCents))
  }));

  const committedDebtBudget = toSafeCents(
    sumCents(debtBalances.map((d) => d.minPay)) + Math.max(0, toSafeCents(input.extraDebtPaymentCents))
  );

  const clampedSavingsRate = Math.max(0, Math.min(95, assumptions.savingsRatePct));
  const monthlySavingsCents = toSafeCents(
    (Math.max(0, toSafeCents(monthlyIncomeCents)) * Math.round(clampedSavingsRate * 10)) / 1000
  );
  const investSharePct = Math.max(0, Math.min(100, assumptions.investmentAllocationPct));
  const monthlyInvestContrib = toSafeCents((monthlySavingsCents * investSharePct) / 100);
  const monthlyCashContrib = toSafeCents(monthlySavingsCents - monthlyInvestContrib);

  const initialDebtCents = sumCents(debtBalances.map((d) => d.balance));
  const points: ForecastMonthPoint[] = [
    {
      monthIndex: 0,
      month: startMonth,
      label: formatMonthLabel(startMonth),
      cashCents,
      investmentsCents,
      debtCents: initialDebtCents,
      netWorthCents: toSafeCents(cashCents + investmentsCents - initialDebtCents),
      cumulativeSavingsCents: 0
    }
  ];

  let cumulativeSavingsCents: Cents = 0;

  for (let m = 1; m <= horizon; m++) {
    // Compound investments using integer milli-percent math
    const investmentGain = computeMonthlyRateCents(investmentsCents, assumptions.annualReturnPct);
    investmentsCents = toSafeCents(investmentsCents + investmentGain + monthlyInvestContrib);
    cashCents = toSafeCents(cashCents + monthlyCashContrib);
    cumulativeSavingsCents = toSafeCents(cumulativeSavingsCents + monthlySavingsCents);

    // Step debts forward with cascading minimum payments (Avalanche priority)
    let remainingDebtBudget = committedDebtBudget;
    for (const d of debtBalances) {
      if (d.balance <= 0) continue;
      const interest = computeMonthlyInterestCents(d.balance, d.apr);
      d.balance = toSafeCents(d.balance + interest);
      const minPay = Math.min(d.balance, d.minPay, remainingDebtBudget);
      d.balance = toSafeCents(d.balance - minPay);
      remainingDebtBudget = toSafeCents(remainingDebtBudget - minPay);
    }

    if (remainingDebtBudget > 0) {
      const sorted = [...debtBalances].filter((d) => d.balance > 0).sort((a, b) => b.apr - a.apr);
      for (const d of sorted) {
        if (remainingDebtBudget <= 0) break;
        const pay = Math.min(d.balance, remainingDebtBudget);
        d.balance = toSafeCents(d.balance - pay);
        remainingDebtBudget = toSafeCents(remainingDebtBudget - pay);
      }
    }

    const totalDebtCents = sumCents(debtBalances.map((d) => d.balance));
    const monthStr = shiftMonth(startMonth, m);
    points.push({
      monthIndex: m,
      month: monthStr,
      label: formatMonthLabel(monthStr),
      cashCents,
      investmentsCents,
      debtCents: totalDebtCents,
      netWorthCents: toSafeCents(cashCents + investmentsCents - totalDebtCents),
      cumulativeSavingsCents
    });
  }

  return points;
}

export function computeEmergencyRunway(
  liquidCashCents: Cents,
  monthlyEssentialExpensesCents: Cents,
  targetRunwayMonths: number
): EmergencyRunwayMetrics {
  const safeCash = Math.max(0, toSafeCents(liquidCashCents));
  const safeEssential = Math.max(0, toSafeCents(monthlyEssentialExpensesCents));
  const safeTarget = Math.max(1, targetRunwayMonths);

  const runwayMonths =
    safeEssential > 0 ? Math.round((safeCash / safeEssential) * 10) / 10 : safeCash > 0 ? 99 : 0;

  const targetCents = toSafeCents(safeEssential * safeTarget);
  const gapCents = Math.max(0, toSafeCents(targetCents - safeCash));

  let status: 'strong' | 'building' | 'critical' = 'critical';
  if (runwayMonths >= safeTarget) {
    status = 'strong';
  } else if (runwayMonths >= safeTarget * 0.5) {
    status = 'building';
  }

  return {
    liquidCashCents: safeCash,
    monthlyEssentialExpensesCents: safeEssential,
    runwayMonths,
    targetRunwayMonths: safeTarget,
    gapCents,
    status
  };
}

export interface GoalProgress {
  goal: SavingsGoal;
  progressPct: number;
  remainingCents: Cents;
  monthsToTarget: number | null;
}

export function computeGoalProgress(goal: SavingsGoal): GoalProgress {
  const remainingCents = Math.max(0, toSafeCents(goal.targetCents - goal.currentCents));
  const progressPct = Math.min(100, percentOf(goal.currentCents, goal.targetCents));
  const monthsToTarget =
    remainingCents === 0
      ? 0
      : goal.monthlyContributionCents > 0
        ? Math.ceil(remainingCents / goal.monthlyContributionCents)
        : null;

  return {
    goal,
    progressPct,
    remainingCents,
    monthsToTarget
  };
}
