import type {
  Cents,
  DebtAccount,
  DebtComparisonResult,
  DebtPayoffOrderItem,
  DebtSchedulePoint,
  DebtSimulationResult,
  DebtStrategy
} from '../types.js';
import { formatMonthLabel, shiftMonth } from './budget.js';
import { computeMonthlyRateCents, sumCents, toSafeCents } from './money.js';

const MAX_SIMULATION_MONTHS = 600; // 50-year cap

interface WorkingDebt {
  id: string;
  name: string;
  balanceCents: Cents;
  apr: number;
  minPaymentCents: Cents;
  interestPaidCents: Cents;
  paidOffMonth: number | null;
}

function sortTargets(debts: WorkingDebt[], strategy: DebtStrategy): WorkingDebt[] {
  return debts
    .filter((d) => d.balanceCents > 0)
    .sort((a, b) => {
      if (strategy === 'snowball') {
        if (a.balanceCents !== b.balanceCents) return a.balanceCents - b.balanceCents;
        return b.apr - a.apr;
      }
      // avalanche: highest APR first, tie-break smallest balance
      if (a.apr !== b.apr) return b.apr - a.apr;
      return a.balanceCents - b.balanceCents;
    });
}

/**
 * Exact integer-cent monthly interest accrual using milli-percent integer scaling.
 */
export function computeMonthlyInterestCents(balanceCents: Cents, apr: number): Cents {
  if (balanceCents <= 0 || apr <= 0) return 0;
  return computeMonthlyRateCents(balanceCents, apr);
}

/**
 * Simulate debt payoff using Snowball or Avalanche strategy.
 * Uses strict integer cents and cascades freed minimum payments into remaining targets.
 */
export function simulateDebtPayoff(
  accounts: readonly DebtAccount[],
  extraMonthlyPaymentCents: Cents,
  strategy: DebtStrategy,
  startMonth: string
): DebtSimulationResult {
  const activeAccounts = accounts.filter((a) => toSafeCents(a.balanceCents) > 0);
  const initialDebtCents = sumCents(activeAccounts.map((a) => a.balanceCents));

  if (activeAccounts.length === 0 || initialDebtCents <= 0) {
    return {
      strategy,
      monthsToPayoff: 0,
      payoffDate: startMonth,
      totalInterestCents: 0,
      totalPaidCents: 0,
      initialDebtCents: 0,
      unpayable: false,
      schedule: [
        {
          monthIndex: 0,
          monthLabel: formatMonthLabel(startMonth, true),
          totalRemainingCents: 0,
          interestPaidCents: 0,
          principalPaidCents: 0
        }
      ],
      payoffOrder: []
    };
  }

  const working: WorkingDebt[] = activeAccounts.map((a) => ({
    id: a.id,
    name: a.name,
    balanceCents: toSafeCents(a.balanceCents),
    apr: Math.max(0, a.apr),
    minPaymentCents: Math.max(0, toSafeCents(a.minPaymentCents)),
    interestPaidCents: 0,
    paidOffMonth: null
  }));

  const totalMonthlyBudgetCents = toSafeCents(
    sumCents(working.map((d) => d.minPaymentCents)) + Math.max(0, toSafeCents(extraMonthlyPaymentCents))
  );

  const schedule: DebtSchedulePoint[] = [
    {
      monthIndex: 0,
      monthLabel: formatMonthLabel(startMonth, true),
      totalRemainingCents: initialDebtCents,
      interestPaidCents: 0,
      principalPaidCents: 0
    }
  ];

  const payoffOrder: DebtPayoffOrderItem[] = [];
  let totalInterestCents: Cents = 0;
  let totalPaidCents: Cents = 0;
  let monthIndex = 0;
  let unpayable = false;
  let stagnantMonths = 0;

  while (monthIndex < MAX_SIMULATION_MONTHS) {
    const remainingBefore = sumCents(working.map((d) => d.balanceCents));
    if (remainingBefore <= 0) break;

    monthIndex++;
    let monthInterestCents: Cents = 0;
    let monthPaidCents: Cents = 0;

    // Step 1: Accrue monthly interest on all open debts
    for (const debt of working) {
      if (debt.balanceCents <= 0) continue;
      const interest = computeMonthlyInterestCents(debt.balanceCents, debt.apr);
      debt.balanceCents = toSafeCents(debt.balanceCents + interest);
      debt.interestPaidCents = toSafeCents(debt.interestPaidCents + interest);
      monthInterestCents = toSafeCents(monthInterestCents + interest);
      totalInterestCents = toSafeCents(totalInterestCents + interest);
    }

    if (totalMonthlyBudgetCents <= 0 || (monthIndex === 1 && totalMonthlyBudgetCents <= monthInterestCents)) {
      unpayable = true;
      break;
    }

    let remainingBudget = totalMonthlyBudgetCents;

    // Step 2: Pay minimum payments on all open debts
    for (const debt of working) {
      if (debt.balanceCents <= 0 || remainingBudget <= 0) continue;
      const payment = Math.min(debt.balanceCents, debt.minPaymentCents, remainingBudget);
      debt.balanceCents = toSafeCents(debt.balanceCents - payment);
      remainingBudget = toSafeCents(remainingBudget - payment);
      monthPaidCents = toSafeCents(monthPaidCents + payment);
      totalPaidCents = toSafeCents(totalPaidCents + payment);

      if (debt.balanceCents === 0 && debt.paidOffMonth === null) {
        debt.paidOffMonth = monthIndex;
        payoffOrder.push({
          debtId: debt.id,
          name: debt.name,
          payoffMonthIndex: monthIndex,
          payoffDate: shiftMonth(startMonth, monthIndex),
          interestPaidCents: debt.interestPaidCents
        });
      }
    }

    // Step 3: Cascade all remaining budget (extra + freed minimums) to prioritized target(s)
    while (remainingBudget > 0) {
      const targets = sortTargets(working, strategy);
      const top = targets[0];
      if (!top) break;

      const extraPay = Math.min(top.balanceCents, remainingBudget);
      top.balanceCents = toSafeCents(top.balanceCents - extraPay);
      remainingBudget = toSafeCents(remainingBudget - extraPay);
      monthPaidCents = toSafeCents(monthPaidCents + extraPay);
      totalPaidCents = toSafeCents(totalPaidCents + extraPay);

      if (top.balanceCents === 0 && top.paidOffMonth === null) {
        top.paidOffMonth = monthIndex;
        payoffOrder.push({
          debtId: top.id,
          name: top.name,
          payoffMonthIndex: monthIndex,
          payoffDate: shiftMonth(startMonth, monthIndex),
          interestPaidCents: top.interestPaidCents
        });
      }
    }

    const totalRemainingAfter = sumCents(working.map((d) => d.balanceCents));
    const principalPaidCents = Math.max(0, toSafeCents(monthPaidCents - monthInterestCents));

    schedule.push({
      monthIndex,
      monthLabel: formatMonthLabel(shiftMonth(startMonth, monthIndex), true),
      totalRemainingCents: totalRemainingAfter,
      interestPaidCents: monthInterestCents,
      principalPaidCents
    });

    if (totalRemainingAfter <= 0) break;

    if (totalRemainingAfter >= remainingBefore) {
      stagnantMonths++;
      if (stagnantMonths >= 2) {
        unpayable = true;
        break;
      }
    } else {
      stagnantMonths = 0;
    }
  }

  if (sumCents(working.map((d) => d.balanceCents)) > 0) {
    unpayable = true;
  }

  return {
    strategy,
    monthsToPayoff: monthIndex,
    payoffDate: shiftMonth(startMonth, monthIndex),
    totalInterestCents,
    totalPaidCents,
    initialDebtCents,
    unpayable,
    schedule,
    payoffOrder
  };
}

export function compareDebtStrategies(
  accounts: readonly DebtAccount[],
  extraMonthlyPaymentCents: Cents,
  startMonth: string
): DebtComparisonResult {
  const snowball = simulateDebtPayoff(accounts, extraMonthlyPaymentCents, 'snowball', startMonth);
  const avalanche = simulateDebtPayoff(accounts, extraMonthlyPaymentCents, 'avalanche', startMonth);

  const interestSavedWithAvalancheCents = toSafeCents(
    snowball.totalInterestCents - avalanche.totalInterestCents
  );
  const monthsSavedWithAvalanche = snowball.monthsToPayoff - avalanche.monthsToPayoff;

  let recommendedStrategy: DebtStrategy | 'tie' = 'tie';
  if (interestSavedWithAvalancheCents > 0 || monthsSavedWithAvalanche > 0) {
    recommendedStrategy = 'avalanche';
  } else if (interestSavedWithAvalancheCents < 0 || monthsSavedWithAvalanche < 0) {
    recommendedStrategy = 'snowball';
  }

  return {
    snowball,
    avalanche,
    interestSavedWithAvalancheCents,
    monthsSavedWithAvalanche,
    recommendedStrategy
  };
}
