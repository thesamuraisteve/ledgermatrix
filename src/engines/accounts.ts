import type {
  Account,
  AccountBalanceSummary,
  AccountType,
  CategorizationRule,
  CategoryEnvelope,
  Cents,
  Transaction
} from '../types.js';
import { dollarsToCents, sumCents, toSafeCents } from '../core/money.js';

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  checking: 'Checking',
  savings: 'Savings',
  credit_card: 'Credit Card',
  investment: 'Investment'
};

export const DEFAULT_ACCOUNT_ID = 'acct_checking';

export function createDefaultAccounts(options: { zeroBalance?: boolean } = {}): Account[] {
  const zero = options.zeroBalance === true;
  const bal = (dollars: number) => (zero ? 0 : dollarsToCents(dollars));
  return [
    {
      id: 'acct_checking',
      name: 'Checking',
      type: 'checking',
      openingBalanceCents: bal(4850),
      color: '#38bdf8'
    },
    {
      id: 'acct_savings',
      name: 'Savings',
      type: 'savings',
      openingBalanceCents: bal(14800),
      color: '#22d3ee'
    },
    {
      id: 'acct_credit',
      name: 'Credit Card',
      type: 'credit_card',
      openingBalanceCents: bal(-1250),
      color: '#f43f5e'
    },
    {
      id: 'acct_investment',
      name: 'Investment',
      type: 'investment',
      openingBalanceCents: bal(42500),
      color: '#10b981'
    }
  ];
}

export function createDefaultCategorizationRules(): CategorizationRule[] {
  return [
    {
      id: 'rule_transport',
      keyword: 'uber / lyft / metro / shell / transit / fuel',
      categoryId: 'transport',
      accountId: 'acct_credit',
      enabled: true
    },
    {
      id: 'rule_groceries',
      keyword: 'woolworths / trader joe / trader joes / costco / coles / aldi / fresh market',
      categoryId: 'groceries',
      accountId: 'acct_credit',
      enabled: true
    },
    {
      id: 'rule_subs',
      keyword: 'netflix / spotify / hulu / icloud / youtube / streaming / cloud',
      categoryId: 'fun',
      accountId: 'acct_credit',
      enabled: true
    },
    {
      id: 'rule_dining',
      keyword: 'starbucks / coffee / ramen / bistro / cafe / restaurant',
      categoryId: 'dining',
      accountId: 'acct_credit',
      enabled: true
    },
    {
      id: 'rule_housing',
      keyword: 'rent / electric / fiber / internet / water / utility',
      categoryId: 'housing',
      accountId: 'acct_checking',
      enabled: true
    },
    {
      id: 'rule_health',
      keyword: 'gym / pharmacy / dental / fitness / clinic',
      categoryId: 'health',
      accountId: 'acct_credit',
      enabled: true
    },
    {
      id: 'rule_invest',
      keyword: 'vti / vxus / vanguard / index / brokerage',
      categoryId: 'investments',
      accountId: 'acct_investment',
      enabled: true
    }
  ];
}

/**
 * Roll up live balances for every account from its opening balance + assigned transactions.
 * Transactions without an `accountId` roll into the first checking account (or first account).
 */
export function computeAccountBalances(
  accounts: readonly Account[],
  transactions: readonly Transaction[]
): AccountBalanceSummary[] {
  if (accounts.length === 0) return [];

  const defaultAcctId =
    accounts.find((a) => a.type === 'checking')?.id ?? accounts[0]!.id;
  const accountSet = new Set(accounts.map((a) => a.id));

  const totals = new Map<string, { inflow: Cents; outflow: Cents; count: number }>();
  for (const acct of accounts) {
    totals.set(acct.id, { inflow: 0, outflow: 0, count: 0 });
  }

  for (const tx of transactions) {
    const targetId = tx.accountId && accountSet.has(tx.accountId) ? tx.accountId : defaultAcctId;
    const bucket = totals.get(targetId);
    if (!bucket) continue;
    bucket.count++;
    if (tx.type === 'income') {
      bucket.inflow = toSafeCents(bucket.inflow + tx.amountCents);
    } else {
      bucket.outflow = toSafeCents(bucket.outflow + tx.amountCents);
    }
  }

  return accounts.map((account) => {
    const bucket = totals.get(account.id) ?? { inflow: 0, outflow: 0, count: 0 };
    const balanceCents = toSafeCents(
      account.openingBalanceCents + bucket.inflow - bucket.outflow
    );
    return {
      account,
      balanceCents,
      inflowCents: bucket.inflow,
      outflowCents: bucket.outflow,
      transactionCount: bucket.count
    };
  });
}

export function computeNetAccountTotalCents(summaries: readonly AccountBalanceSummary[]): Cents {
  return sumCents(summaries.map((s) => s.balanceCents));
}

export interface RuleMatchResult {
  rule: CategorizationRule;
  matchedTerm: string;
  categoryId: string;
  accountId?: string;
}

/**
 * Match a transaction description against enabled keyword rules.
 * Supports multi-term rules separated by `/`, `,`, or `|` (e.g. "woolworths/trader joes").
 * Case-insensitive substring matching; prefers longest matched keyword term for specificity.
 */
export function matchCategorizationRule(
  description: string,
  rules: readonly CategorizationRule[],
  envelopes?: readonly CategoryEnvelope[]
): RuleMatchResult | null {
  const normalizedDesc = description.trim().toLowerCase();
  if (!normalizedDesc) return null;

  const validEnvelopeIds = envelopes ? new Set(envelopes.map((e) => e.id)) : null;

  let best: RuleMatchResult | null = null;

  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (validEnvelopeIds && !validEnvelopeIds.has(rule.categoryId)) continue;

    const terms = rule.keyword
      .split(/[/,|]/)
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    for (const term of terms) {
      if (normalizedDesc.includes(term)) {
        if (!best || term.length > best.matchedTerm.length) {
          best = {
            rule,
            matchedTerm: term,
            categoryId: rule.categoryId,
            accountId: rule.accountId
          };
        }
      }
    }
  }

  return best;
}
