import type { Cents, CurrencyCode, CurrencyConfig } from '../types.js';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', label: 'JPY (¥)', decimals: 0 }
};

export const CURRENCY_LIST: CurrencyConfig[] = Object.values(CURRENCIES);

/**
 * Convert a decimal unit value (e.g. 19.99 or -1.005) into exact integer cents.
 * Symmetric rounding away from zero on half-cent boundaries avoids negative-value bias.
 */
export function dollarsToCents(amount: number): Cents {
  if (!Number.isFinite(amount) || amount === 0) return 0;
  const sign = amount < 0 ? -1 : 1;
  return sign * Math.round((Math.abs(amount) + Number.EPSILON) * 100);
}

/**
 * Convert integer cents to decimal units.
 */
export function centsToDollars(cents: Cents): number {
  return toSafeCents(cents) / 100;
}

/**
 * Ensure any numeric value is coerced to a safe integer cent amount (avoids -0).
 */
export function toSafeCents(value: number): Cents {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
}

/**
 * Exact sum of integer cent values.
 */
export function sumCents(values: readonly Cents[]): Cents {
  let total = 0;
  for (const v of values) {
    total += toSafeCents(v);
  }
  return total === 0 ? 0 : total;
}

/**
 * Multiply integer cents by a basis-point / milli-percent rate without binary float drift.
 * Example: multiplyByAnnualRateMonthly(100000, 19.99) => round(100000 * 19990 / 1200000) = 1666 cents.
 */
export function computeMonthlyRateCents(principalCents: Cents, annualRatePct: number): Cents {
  if (!Number.isFinite(principalCents) || !Number.isFinite(annualRatePct)) return 0;
  if (principalCents === 0 || annualRatePct === 0) return 0;
  const scaledRate = Math.round(annualRatePct * 1000); // milli-percent (e.g. 19.99% -> 19990)
  return toSafeCents((toSafeCents(principalCents) * scaledRate) / 1_200_000);
}

/**
 * Parse a user-entered or bank-CSV currency string into exact integer cents using string arithmetic.
 * Handles "$1,234.56", "($45.20)", "-A$99.50", "€1.234,56", "1234.567" (round half up), etc.
 */
export function parseMoneyInput(raw: string): Cents {
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  const isAccountingNeg = /^\(.*\)$/.test(trimmed);
  const hasMinus = trimmed.includes('-');
  const negative = isAccountingNeg || hasMinus;

  let cleaned = trimmed.replace(/[^0-9.,]/g, '');
  if (!cleaned) return 0;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma > lastDot) {
    const decimalsAfterComma = cleaned.length - lastComma - 1;
    // European decimal separator (e.g. "1.234,56" or "45,5")
    if (decimalsAfterComma <= 2) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Thousands comma like "1,234,567"
      cleaned = cleaned.replace(/,/g, '');
    }
  } else {
    cleaned = cleaned.replace(/,/g, '');
  }

  // Handle multiple dots if malformed (keep last dot as decimal)
  const dotParts = cleaned.split('.');
  let wholeStr = dotParts[0] || '0';
  let fracStr = '';
  if (dotParts.length === 2) {
    fracStr = dotParts[1] || '';
  } else if (dotParts.length > 2) {
    fracStr = dotParts.pop() || '';
    wholeStr = dotParts.join('');
  }

  const whole = Number.parseInt(wholeStr || '0', 10);
  if (!Number.isFinite(whole)) return 0;

  const paddedFrac = fracStr.padEnd(3, '0');
  const twoDigits = Number.parseInt(paddedFrac.slice(0, 2), 10) || 0;
  const thirdDigit = Number.parseInt(paddedFrac.slice(2, 3), 10) || 0;
  const roundUp = thirdDigit >= 5 ? 1 : 0;

  const totalCents = whole * 100 + twoDigits + roundUp;
  if (totalCents === 0) return 0;
  return negative ? -totalCents : totalCents;
}

/**
 * Format integer cents into a clean, uniform compact string for chart Y-axes and compact badges.
 * Examples (USD): $0, $250, $500, $1k, $4.5k, $18k, $1.2M (never mixes $0.00 with $4.4k).
 */
export function formatAxisMoney(cents: Cents, currency: CurrencyCode = 'USD'): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const safe = toSafeCents(cents);
  const isNeg = safe < 0;
  const absUnits = Math.abs(safe) / 100;

  let formattedNum: string;
  if (absUnits === 0) {
    formattedNum = '0';
  } else if (absUnits >= 1_000_000) {
    const m = absUnits / 1_000_000;
    formattedNum = `${m.toFixed(m >= 10 ? 1 : 2).replace(/\.?0+$/, '')}M`;
  } else if (absUnits >= 1_000) {
    const k = absUnits / 1_000;
    formattedNum = `${k.toFixed(k >= 100 ? 0 : 1).replace(/\.0$/, '')}k`;
  } else {
    formattedNum = Math.round(absUnits).toLocaleString('en-US', {
      maximumFractionDigits: 0
    });
  }

  const sign = isNeg && formattedNum !== '0' ? '-' : '';
  return `${sign}${cfg.symbol}${formattedNum}`;
}

/**
 * Format integer cents for display in the chosen currency.
 */
export function formatMoney(
  cents: Cents,
  currency: CurrencyCode = 'USD',
  options: { signed?: boolean; compact?: boolean } = {}
): string {
  if (options.compact) {
    const base = formatAxisMoney(cents, currency);
    if (options.signed && toSafeCents(cents) > 0) {
      return `+${base}`;
    }
    return base;
  }

  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const safe = toSafeCents(cents);
  const isNeg = safe < 0;
  const absCents = Math.abs(safe);
  const units = absCents / 100;

  let formattedNum: string;
  if (cfg.decimals === 0) {
    formattedNum = Math.round(units).toLocaleString('en-US', {
      maximumFractionDigits: 0
    });
  } else {
    formattedNum = units.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  const sign = isNeg ? '-' : options.signed && safe > 0 ? '+' : '';
  return `${sign}${cfg.symbol}${formattedNum}`;
}

/**
 * Compute integer-safe percentage (rounded to 1 decimal place).
 */
export function percentOf(partCents: Cents, wholeCents: Cents): number {
  const safePart = toSafeCents(partCents);
  const safeWhole = toSafeCents(wholeCents);
  if (safeWhole <= 0) return safePart > 0 ? 100 : 0;
  return Math.round((safePart / safeWhole) * 1000) / 10;
}

/**
 * Format cents as plain numeric string for form inputs (e.g. "1250.00").
 */
export function centsToInputValue(cents: Cents): string {
  const safe = toSafeCents(cents);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}
