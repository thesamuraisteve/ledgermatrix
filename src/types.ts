export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'AUD' | 'JPY';

export type ThemeMode = 'dark' | 'light';

export type TransactionType = 'income' | 'expense';

export type EnvelopeStatus = 'healthy' | 'warning' | 'overspent';

export type AccountType = 'checking' | 'savings' | 'credit_card' | 'investment';

export type RecurringCadence = 'monthly' | 'biweekly' | 'annual';

export type TabId =
  | 'overview'
  | 'budget'
  | 'transactions'
  | 'recurring'
  | 'debt'
  | 'forecast'
  | 'data';

export type Cents = number;

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalanceCents: Cents;
  color: string;
}

export interface AccountBalanceSummary {
  account: Account;
  balanceCents: Cents;
  inflowCents: Cents;
  outflowCents: Cents;
  transactionCount: number;
}

export interface CategorizationRule {
  id: string;
  /** Keyword or slash/comma-separated aliases, e.g. "woolworths/trader joes" */
  keyword: string;
  categoryId: string;
  accountId?: string;
  enabled: boolean;
}

export interface CategoryEnvelope {
  id: string;
  name: string;
  color: string;
  /** Default monthly budget in integer cents */
  monthlyBudgetCents: Cents;
  /** Per-month budget overrides keyed by YYYY-MM */
  monthlyOverrides?: Record<string, Cents>;
  /** Carry unused balance (or deficit) into future months */
  rollover: boolean;
  /** Counts toward essential living expenses for emergency runway */
  essential: boolean;
}

export interface Transaction {
  id: string;
  /** ISO date string YYYY-MM-DD */
  date: string;
  description: string;
  amountCents: Cents;
  type: TransactionType;
  categoryId: string;
  /** Optional account link (defaults to Checking when omitted) */
  accountId?: string;
  tags: string[];
  notes?: string;
  recurringTemplateId?: string;
}

export interface RecurringTemplate {
  id: string;
  name: string;
  amountCents: Cents;
  type: TransactionType;
  categoryId: string;
  /** Billing cadence: monthly (default), biweekly, or annual */
  cadence?: RecurringCadence;
  /** Day of month 1-28 */
  dayOfMonth: number;
  /** Month of year 1-12 (used when cadence is 'annual') */
  annualMonth?: number;
  /** Optional account link */
  accountId?: string;
  /** Marks recurring expense as a subscription for Subscription Radar */
  isSubscription?: boolean;
  /** User-flagged as unused/cancel candidate for savings estimator */
  flaggedUnused?: boolean;
  tags: string[];
  active: boolean;
  /** Months (YYYY-MM) where this template has already been posted */
  postedMonths: string[];
}

export interface DebtAccount {
  id: string;
  name: string;
  balanceCents: Cents;
  /** Annual Percentage Rate, e.g. 22.99 for 22.99% */
  apr: number;
  minPaymentCents: Cents;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetCents: Cents;
  currentCents: Cents;
  monthlyContributionCents: Cents;
  color: string;
}

export interface ForecastAssumptions {
  liquidCashCents: Cents;
  investmentBalanceCents: Cents;
  /** Percentage of monthly income saved, 0-90 */
  savingsRatePct: number;
  /** Expected annual investment return percentage, e.g. 7.0 */
  annualReturnPct: number;
  /** Share of monthly savings directed to investments (remainder to cash), 0-100 */
  investmentAllocationPct: number;
  /** Target emergency runway in months */
  targetRunwayMonths: number;
  /** v2.0: FIRE simulation horizon in years (1-30) */
  horizonYears?: number;
  /** v2.0: Expected annual inflation percentage, e.g. 2.5 */
  inflationPct?: number;
  /** v2.0: Safe Withdrawal Rate percentage, e.g. 3.5 or 4.0 */
  safeWithdrawalRatePct?: number;
}

export interface WorkspaceSettings {
  currency: CurrencyCode;
  theme: ThemeMode;
  activeMonth: string; // YYYY-MM
  extraDebtPaymentCents: Cents;
}

export interface WorkspaceState {
  version: number;
  settings: WorkspaceSettings;
  accounts?: Account[];
  rules?: CategorizationRule[];
  envelopes: CategoryEnvelope[];
  transactions: Transaction[];
  recurringTemplates: RecurringTemplate[];
  debts: DebtAccount[];
  goals: SavingsGoal[];
  forecast: ForecastAssumptions;
}

export interface EnvelopeSummary {
  envelope: CategoryEnvelope;
  budgetedCents: Cents;
  rolloverCents: Cents;
  spentCents: Cents;
  availableCents: Cents;
  utilizationPct: number;
  status: EnvelopeStatus;
}

export interface MonthlyBudgetSnapshot {
  month: string;
  incomeCents: Cents;
  totalExpenseCents: Cents;
  netCashFlowCents: Cents;
  totalBudgetedCents: Cents;
  readyToAssignCents: Cents;
  envelopeSummaries: EnvelopeSummary[];
  essentialSpendCents: Cents;
  savingsRatePct: number;
}

export interface MonthlyCashFlowPoint {
  month: string;
  label: string;
  incomeCents: Cents;
  expenseCents: Cents;
  netCents: Cents;
}

export type DebtStrategy = 'snowball' | 'avalanche';

export interface DebtSchedulePoint {
  monthIndex: number;
  monthLabel: string;
  totalRemainingCents: Cents;
  interestPaidCents: Cents;
  principalPaidCents: Cents;
}

export interface DebtPayoffOrderItem {
  debtId: string;
  name: string;
  payoffMonthIndex: number;
  payoffDate: string;
  interestPaidCents: Cents;
}

export interface DebtSimulationResult {
  strategy: DebtStrategy;
  monthsToPayoff: number;
  payoffDate: string;
  totalInterestCents: Cents;
  totalPaidCents: Cents;
  initialDebtCents: Cents;
  unpayable: boolean;
  schedule: DebtSchedulePoint[];
  payoffOrder: DebtPayoffOrderItem[];
}

export interface DebtComparisonResult {
  snowball: DebtSimulationResult;
  avalanche: DebtSimulationResult;
  interestSavedWithAvalancheCents: Cents;
  monthsSavedWithAvalanche: number;
  recommendedStrategy: DebtStrategy | 'tie';
}

export interface ForecastMonthPoint {
  monthIndex: number;
  month: string;
  label: string;
  cashCents: Cents;
  investmentsCents: Cents;
  debtCents: Cents;
  netWorthCents: Cents;
  cumulativeSavingsCents: Cents;
}

export interface FireYearPoint {
  yearIndex: number;
  monthIndex: number;
  month: string;
  label: string;
  nominalNetWorthCents: Cents;
  realNetWorthCents: Cents;
  investmentsCents: Cents;
  cashCents: Cents;
  debtCents: Cents;
  fiTargetCents: Cents;
  coastFireRequiredCents: Cents;
}

export interface FireMilestone {
  id: string;
  label: string;
  targetCents: Cents;
  reached: boolean;
  monthIndex: number | null;
  yearOffset: number | null;
  date: string | null;
}

export interface FireProjectionResult {
  horizonYears: number;
  realAnnualReturnPct: number;
  nominalAnnualReturnPct: number;
  inflationPct: number;
  safeWithdrawalRatePct: number;
  monthlySavingsCents: Cents;
  annualExpensesCents: Cents;
  fiTargetCents: Cents;
  coastFireTargetTodayCents: Cents;
  isCoastFireToday: boolean;
  coastFireDate: string | null;
  fiReached: boolean;
  fiDate: string | null;
  monthsToFi: number | null;
  yearsToFi: number | null;
  startingNetWorthCents: Cents;
  endingRealNetWorthCents: Cents;
  endingNominalNetWorthCents: Cents;
  yearlyPoints: FireYearPoint[];
  milestones: FireMilestone[];
}

export interface EmergencyRunwayMetrics {
  liquidCashCents: Cents;
  monthlyEssentialExpensesCents: Cents;
  runwayMonths: number;
  targetRunwayMonths: number;
  gapCents: Cents;
  status: 'strong' | 'building' | 'critical';
}

export interface CsvColumnMapping {
  dateCol: number;
  descriptionCol: number;
  amountCol: number;
  debitCol: number; // -1 if unused
  creditCol: number; // -1 if unused
  categoryCol: number; // -1 if unused
  typeCol: number; // -1 if unused
  tagsCol: number; // -1 if unused
}
