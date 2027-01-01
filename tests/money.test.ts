import { describe, expect, it } from 'vitest';
import {
  centsToInputValue,
  computeMonthlyRateCents,
  dollarsToCents,
  formatAxisMoney,
  formatMoney,
  parseMoneyInput,
  percentOf,
  sumCents
} from '../src/core/money.js';

describe('money integer-cent arithmetic', () => {
  it('avoids classic IEEE-754 floating-point drift on 0.1 + 0.2 and 19.99', () => {
    expect(dollarsToCents(0.1) + dollarsToCents(0.2)).toBe(30);
    expect(dollarsToCents(19.99)).toBe(1999);
    expect(dollarsToCents(-1.005)).toBe(-101);
    expect(dollarsToCents(1.005)).toBe(101);
  });

  it('parses US, European, accounting parentheses, and currency symbols accurately', () => {
    expect(parseMoneyInput('$1,234.56')).toBe(123456);
    expect(parseMoneyInput('($45.20)')).toBe(-4520);
    expect(parseMoneyInput('-A$99.5')).toBe(-9950);
    expect(parseMoneyInput('€1.234,56')).toBe(123456);
    expect(parseMoneyInput('12.345')).toBe(1235);
    expect(parseMoneyInput('')).toBe(0);
  });

  it('formats all 5 supported currencies including zero-decimal JPY', () => {
    expect(formatMoney(125050, 'USD')).toBe('$1,250.50');
    expect(formatMoney(-4250, 'EUR')).toBe('-€42.50');
    expect(formatMoney(9999, 'GBP', { signed: true })).toBe('+£99.99');
    expect(formatMoney(50000, 'AUD')).toBe('A$500.00');
    expect(formatMoney(150000, 'JPY')).toBe('¥1,500');
  });

  it('formats uniform compact Y-axis currency ticks without mixing decimals', () => {
    expect(formatAxisMoney(0, 'USD')).toBe('$0');
    expect(formatAxisMoney(25_000, 'USD')).toBe('$250');
    expect(formatAxisMoney(50_000, 'USD')).toBe('$500');
    expect(formatAxisMoney(100_000, 'USD')).toBe('$1k');
    expect(formatAxisMoney(450_000, 'USD')).toBe('$4.5k');
    expect(formatAxisMoney(1_800_000, 'USD')).toBe('$18k');
    expect(formatAxisMoney(-250_000, 'EUR')).toBe('-€2.5k');
    expect(formatMoney(0, 'USD', { compact: true })).toBe('$0');
    expect(formatMoney(75_000, 'USD', { compact: true })).toBe('$750');
    expect(formatMoney(100_000, 'USD', { compact: true })).toBe('$1k');
  });

  it('computes monthly interest rate cents with milli-percent precision', () => {
    // $1,000.00 at 24% APR => $20.00/mo = 2000 cents
    expect(computeMonthlyRateCents(100_000, 24)).toBe(2000);
    // $1,000.00 at 19.99% APR => 1665.833... => 1666 cents
    expect(computeMonthlyRateCents(100_000, 19.99)).toBe(1666);
    expect(sumCents([100, 250, -50])).toBe(300);
    expect(percentOf(7500, 10000)).toBe(75);
    expect(centsToInputValue(-12345)).toBe('-123.45');
  });
});
