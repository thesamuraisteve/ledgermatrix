import { describe, expect, it } from 'vitest';
import {
  detectCsvColumnMapping,
  exportTransactionsToCsv,
  importTransactionsFromCsv,
  normalizeDate,
  parseCsv,
  serializeCsv
} from '../src/core/csv.js';
import { createDefaultEnvelopes } from '../src/core/sampleData.js';

describe('RFC-4180 CSV parser, serializer, and bank importer', () => {
  it('parses quoted commas, escaped quotes, embedded LF/CRLF newlines, and UTF-8 BOM', () => {
    const raw =
      '\uFEFFDate,Description,Amount\r\n' +
      '2026-04-01,"Coffee, Tea & ""Artisan"" Bakery",-14.75\r\n' +
      '2026-04-02,"Multi-line\r\nMerchant Note",-32.50\n' +
      '2026-04-03,"Simple\nLine",1200.00\n';

    const rows = parseCsv(raw);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toEqual(['Date', 'Description', 'Amount']);
    expect(rows[1]).toEqual(['2026-04-01', 'Coffee, Tea & "Artisan" Bakery', '-14.75']);
    expect(rows[2]).toEqual(['2026-04-02', 'Multi-line\r\nMerchant Note', '-32.50']);
    expect(rows[3]).toEqual(['2026-04-03', 'Simple\nLine', '1200.00']);
  });

  it('auto-detects European semicolon-delimited CSVs', () => {
    const euroCsv = 'Date;Merchant;Amount\n2026-04-05;Boulangerie;-18,50\n2026-04-06;Salary;3.250,00';
    const rows = parseCsv(euroCsv);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual(['2026-04-05', 'Boulangerie', '-18,50']);
    expect(rows[2]).toEqual(['2026-04-06', 'Salary', '3.250,00']);
  });

  it('normalizes ISO, US MM/DD/YYYY, and EU DD/MM/YYYY bank dates', () => {
    expect(normalizeDate('2026-04-09')).toBe('2026-04-09');
    expect(normalizeDate('04/09/2026')).toBe('2026-04-09');
    expect(normalizeDate('28/04/2026')).toBe('2026-04-28');
    expect(normalizeDate('2026/4/3 14:22:00')).toBe('2026-04-03');
    expect(normalizeDate('not-a-date')).toBeNull();
  });

  it('imports split Debit/Credit bank CSVs and matches envelopes by name', () => {
    const csv = [
      'Transaction Date,Payee,Debit,Credit,Category,Tags',
      '04/02/2026,"Fresh Market, Inc.",84.25,,Groceries,"food;weekly"',
      '04/03/2026,Employer Direct Deposit,,3250.00,Income,salary',
      'bad-date,Broken Row,10.00,,Groceries,'
    ].join('\r\n');

    const rows = parseCsv(csv);
    const mapping = detectCsvColumnMapping(rows[0]!);
    expect(mapping.debitCol).toBe(2);
    expect(mapping.creditCol).toBe(3);

    const res = importTransactionsFromCsv(rows, mapping, createDefaultEnvelopes(), {
      hasHeader: true,
      fallbackCategoryId: 'groceries'
    });

    expect(res.transactions).toHaveLength(2);
    expect(res.skippedRows).toBe(1);
    expect(res.transactions[0]).toMatchObject({
      date: '2026-04-02',
      description: 'Fresh Market, Inc.',
      amountCents: 8425,
      type: 'expense',
      categoryId: 'groceries',
      tags: ['food', 'weekly']
    });
    expect(res.transactions[1]).toMatchObject({
      date: '2026-04-03',
      amountCents: 325_000,
      type: 'income',
      categoryId: 'income'
    });
  });

  it('round-trips exported CSV and neutralizes spreadsheet formula injection in text columns', () => {
    const envelopes = createDefaultEnvelopes();
    const csvOut = exportTransactionsToCsv(
      [
        {
          id: 'tx1',
          date: '2026-04-12',
          description: '=HYPERLINK("http://evil","Click")',
          amountCents: 1999,
          type: 'expense',
          categoryId: 'groceries',
          tags: ['test']
        }
      ],
      envelopes
    );

    const parsed = parseCsv(csvOut);
    expect(parsed[1]![1]!.startsWith("'=HYPERLINK")).toBe(true);
    expect(parsed[1]![3]).toBe('-19.99');

    const serialized = serializeCsv([['A', 'B,C', 'D"E']]);
    expect(parseCsv(serialized)).toEqual([['A', 'B,C', 'D"E']]);
  });
});
