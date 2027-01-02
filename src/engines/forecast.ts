import type {
  Cents,
  DebtAccount,
  EmergencyRunwayMetrics,
  FireMilestone,
  FireProjectionResult,
  FireYearPoint,
  ForecastAssumptions,
  ForecastMonthPoint,
  SavingsGoal
} from '../types.js';
import { formatMonthLabel, shiftMonth } from '../core/budget.js';
import { computeMonthlyInterestCents } from '../core/debt.js';
import { computeMonthlyRateCents, percentOf, sumCents, toSafeCents } from '../core/money.js';

export interface ForecastInput {
  startMonth: string;
  monthlyIncomeCents: Cents;
  assumptions: ForecastAssumptions;
  debts: readonly DebtAccount[];
  extraDebtPaymentCents: Cents;
  horizonMonths?: number;
}

export interface FireProjectionInput {
  startMonth: string;
  monthlyIncomeCents: Cents;
  monthlyExpensesCents: Cents;
  assumptions: ForecastAssumptions;
  debts: readonly DebtAccount[];
  extraDebtPaymentCents: Cents;
}

/**
 * Project net worth, cash runway, investment compounding, and cascading avalanche debt reduction over N months.
 */
export function computeNetWorthForecast(input: ForecastInput): ForecastMonthPoint[] {
  const horizon = Math.max(1, Math.min(360, input.horizonMonths ?? 12));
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

/**
 * Compute Fisher-exact real annual return percentage from nominal return and inflation.
 * real = ((1 + nominal) / (1 + inflation)) - 1
 */
export function computeRealAnnualReturnPct(nominalReturnPct: number, inflationPct: number): number {
  const nominal = nominalReturnPct / 100;
  const inflation = Math.max(-0.5, inflationPct / 100);
  const real = (1 + nominal) / (1 + inflation) - 1;
  return Math.round(real * 10000) / 100;
}

/**
 * Compute 1-30 year FIRE / Coast-FIRE / Net-Worth projection with inflation adjustment,
 * Safe Withdrawal Rate target, exact FI Date, and Milestone markers ($100k, $250k, $500k, FI Target).
 */
export function computeFireProjection(input: FireProjectionInput): FireProjectionResult {
  const horizonYears = Math.max(1, Math.min(30, Math.round(input.assumptions.horizonYears ?? 20)));
  const horizonMonths = horizonYears * 12;
  const nominalAnnualReturnPct = Math.max(0, Math.min(25, input.assumptions.annualReturnPct));
  const inflationPct = Math.max(0, Math.min(15, input.assumptions.inflationPct ?? 2.5));
  const safeWithdrawalRatePct = Math.max(2, Math.min(8, input.assumptions.safeWithdrawalRatePct ?? 4));
  const realAnnualReturnPct = computeRealAnnualReturnPct(nominalAnnualReturnPct, inflationPct);

  const clampedSavingsRate = Math.max(0, Math.min(95, input.assumptions.savingsRatePct));
  const monthlySavingsCents = toSafeCents(
    (Math.max(0, toSafeCents(input.monthlyIncomeCents)) * Math.round(clampedSavingsRate * 10)) / 1000
  );

  // Derive annual living expenses (real today's dollars)
  // If user has expenses, use them; otherwise derive from income * (1 - savingsRate)
  const derivedMonthlyExpenses =
    input.monthlyExpensesCents > 0
      ? toSafeCents(input.monthlyExpensesCents)
      : toSafeCents(Math.max(0, input.monthlyIncomeCents - monthlySavingsCents));
  const annualExpensesCents = toSafeCents(derivedMonthlyExpenses * 12);

  // FI Target = Annual Expenses / SWR (in today's real dollars)
  const fiTargetCents =
    annualExpensesCents > 0
      ? toSafeCents(annualExpensesCents / (safeWithdrawalRatePct / 100))
      : 0;

  const realRateDecimal = realAnnualReturnPct / 100;
  const coastFireForRemainingYears = (remYears: number): Cents => {
    if (fiTargetCents <= 0) return 0;
    if (remYears <= 0) return fiTargetCents;
    const growthFactor = Math.pow(1 + realRateDecimal, remYears);
    if (!Number.isFinite(growthFactor) || growthFactor <= 0) return fiTargetCents;
    return toSafeCents(fiTargetCents / growthFactor);
  };

  const coastFireTargetTodayCents = coastFireForRemainingYears(horizonYears);

  // Run monthly nominal trajectory using existing compounding + debt payoff logic
  const monthlyPoints = computeNetWorthForecast({
    startMonth: input.startMonth,
    monthlyIncomeCents: input.monthlyIncomeCents,
    assumptions: input.assumptions,
    debts: input.debts,
    extraDebtPaymentCents: input.extraDebtPaymentCents,
    horizonMonths
  });

  // Also simulate monthly real (inflation-adjusted) purchasing power by discounting nominal by (1 + inflation)^(m/12)
  const inflationFactorAt = (monthIdx: number): number =>
    Math.pow(1 + inflationPct / 100, monthIdx / 12);

  const realNetWorthAt = (pt: ForecastMonthPoint): Cents =>
    toSafeCents(pt.netWorthCents / inflationFactorAt(pt.monthIndex));

  const startRealNw = realNetWorthAt(monthlyPoints[0]!);
  const isCoastFireToday = fiTargetCents > 0 && startRealNw >= coastFireTargetTodayCents;

  // Detect exact FI date and Coast-FIRE crossover month
  let fiMonthIndex: number | null = null;
  let coastFireMonthIndex: number | null = isCoastFireToday ? 0 : null;

  // Standard milestone targets (in real today's dollars) + FI Target
  const milestoneDefs: Array<{ id: string; label: string; targetCents: Cents }> = [
    { id: 'ms_100k', label: '$100k', targetCents: 100_000_00 },
    { id: 'ms_250k', label: '$250k', targetCents: 250_000_00 },
    { id: 'ms_500k', label: '$500k', targetCents: 500_000_00 }
  ];
  if (fiTargetCents > 0) {
    milestoneDefs.push({ id: 'ms_fi', label: 'FI Target', targetCents: fiTargetCents });
  }

  const milestoneHits = new Map<string, number>();

  for (const pt of monthlyPoints) {
    const realNw = realNetWorthAt(pt);
    if (fiTargetCents > 0 && fiMonthIndex === null && realNw >= fiTargetCents) {
      fiMonthIndex = pt.monthIndex;
    }

    if (fiTargetCents > 0 && coastFireMonthIndex === null) {
      const remYears = Math.max(0, (horizonMonths - pt.monthIndex) / 12);
      const coastReq = coastFireForRemainingYears(remYears);
      if (realNw >= coastReq) {
        coastFireMonthIndex = pt.monthIndex;
      }
    }

    for (const def of milestoneDefs) {
      if (!milestoneHits.has(def.id) && realNw >= def.targetCents) {
        milestoneHits.set(def.id, pt.monthIndex);
      }
    }
  }

  // If FI isn't reached within horizonYears, check up to 45 years for exact FI ETA (if savings/returns are positive)
  if (fiTargetCents > 0 && fiMonthIndex === null && (monthlySavingsCents > 0 || realAnnualReturnPct > 0)) {
    let simNw = realNetWorthAt(monthlyPoints[monthlyPoints.length - 1]!);
    const monthlyRealRate = Math.pow(1 + realRateDecimal, 1 / 12) - 1;
    for (let extraM = horizonMonths + 1; extraM <= 540; extraM++) {
      simNw = toSafeCents(simNw * (1 + monthlyRealRate) + monthlySavingsCents);
      if (simNw >= fiTargetCents) {
        fiMonthIndex = extraM;
        break;
      }
      if (simNw <= 0 && monthlySavingsCents <= 0) break;
    }
  }

  const yearlyPoints: FireYearPoint[] = [];
  for (let y = 0; y <= horizonYears; y++) {
    const mIdx = Math.min(monthlyPoints.length - 1, y * 12);
    const pt = monthlyPoints[mIdx]!;
    const realNw = realNetWorthAt(pt);
    yearlyPoints.push({
      yearIndex: y,
      monthIndex: pt.monthIndex,
      month: pt.month,
      label: y === 0 ? 'Now' : `Yr ${y}`,
      nominalNetWorthCents: pt.netWorthCents,
      realNetWorthCents: realNw,
      investmentsCents: pt.investmentsCents,
      cashCents: pt.cashCents,
      debtCents: pt.debtCents,
      fiTargetCents,
      coastFireRequiredCents: coastFireForRemainingYears(horizonYears - y)
    });
  }

  const milestones: FireMilestone[] = milestoneDefs.map((def) => {
    const hitM = milestoneHits.get(def.id) ?? null;
    return {
      id: def.id,
      label: def.label,
      targetCents: def.targetCents,
      reached: hitM !== null,
      monthIndex: hitM,
      yearOffset: hitM !== null ? Math.round((hitM / 12) * 10) / 10 : null,
      date: hitM !== null ? shiftMonth(input.startMonth, hitM) : null
    };
  });

  const lastYear = yearlyPoints[yearlyPoints.length - 1]!;
  const fiDate = fiMonthIndex !== null ? shiftMonth(input.startMonth, fiMonthIndex) : null;
  const coastFireDate =
    coastFireMonthIndex !== null ? shiftMonth(input.startMonth, coastFireMonthIndex) : null;

  return {
    horizonYears,
    realAnnualReturnPct,
    nominalAnnualReturnPct,
    inflationPct,
    safeWithdrawalRatePct,
    monthlySavingsCents,
    annualExpensesCents,
    fiTargetCents,
    coastFireTargetTodayCents,
    isCoastFireToday,
    coastFireDate,
    fiReached: fiMonthIndex !== null && fiMonthIndex <= horizonMonths,
    fiDate,
    monthsToFi: fiMonthIndex,
    yearsToFi: fiMonthIndex !== null ? Math.round((fiMonthIndex / 12) * 10) / 10 : null,
    startingNetWorthCents: startRealNw,
    endingRealNetWorthCents: lastYear.realNetWorthCents,
    endingNominalNetWorthCents: lastYear.nominalNetWorthCents,
    yearlyPoints,
    milestones
  };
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
