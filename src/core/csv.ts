import type {
  Account,
  CategorizationRule,
  CategoryEnvelope,
  CsvColumnMapping,
  Transaction,
  TransactionType
} from '../types.js';
import { matchCategorizationRule } from '../engines/accounts.js';
import { centsToInputValue, parseMoneyInput } from './money.js';

/**
 * Detect whether a CSV uses comma or semicolon delimiter by scanning the first unquoted line.
 */
export function detectCsvDelimiter(rawText: string): ',' | ';' {
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i++;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes) {
      if (ch === '\n' || ch === '\r') break;
      if (ch === ',') commas++;
      else if (ch === ';') semicolons++;
    }
  }

  return semicolons > commas && commas === 0 ? ';' : ',';
}

/**
 * Hardened RFC-4180 compliant CSV parser.
 * - Handles UTF-8 BOM
 * - Handles quoted fields containing commas, semicolons, LF, and CRLF newlines
 * - Handles escaped double quotes ("") inside quoted fields
 * - Handles empty trailing cells (e.g. "a,b,")
 * - Auto-detects comma vs European semicolon delimiters unless explicitly specified
 */
export function parseCsv(rawText: string, delimiter?: ',' | ';'): string[][] {
  if (!rawText) return [];
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  const sep = delimiter ?? detectCsvDelimiter(text);

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStartedQuoted = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i]!;

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < text.length && text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }

    if (ch === '"' && field.length === 0 && !fieldStartedQuoted) {
      inQuotes = true;
      fieldStartedQuoted = true;
      i++;
      continue;
    }

    if (ch === sep) {
      row.push(fieldStartedQuoted ? field : field.trim());
      field = '';
      fieldStartedQuoted = false;
      i++;
      continue;
    }

    if (ch === '\r') {
      if (i + 1 < text.length && text[i + 1] === '\n') {
        i += 2;
      } else {
        i++;
      }
      row.push(fieldStartedQuoted ? field : field.trim());
      rows.push(row);
      row = [];
      field = '';
      fieldStartedQuoted = false;
      continue;
    }

    if (ch === '\n') {
      row.push(fieldStartedQuoted ? field : field.trim());
      rows.push(row);
      row = [];
      field = '';
      fieldStartedQuoted = false;
      i++;
      continue;
    }

    field += ch;
    i++;
  }

  // Push trailing row if anything was parsed on the last line
  if (field.length > 0 || row.length > 0 || fieldStartedQuoted) {
    row.push(fieldStartedQuoted ? field : field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

/**
 * Neutralize spreadsheet formula prefixes in free-text cells without altering numeric values.
 */
function sanitizeFormulaCell(value: string, isTextCell: boolean): string {
  if (!isTextCell || !value) return value;
  const first = value[0];
  if (first === '=' || first === '@' || first === '\t' || first === '\r') {
    return `'${value}`;
  }
  return value;
}

/**
 * RFC-4180 compliant CSV cell escaping.
 */
export function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function serializeCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');
}

/**
 * Normalize common bank date formats to ISO YYYY-MM-DD.
 */
export function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD (optionally followed by time)
  const isoMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:$|[\sT])/);
  if (isoMatch) {
    const y = Number.parseInt(isoMatch[1]!, 10);
    const m = Number.parseInt(isoMatch[2]!, 10);
    const d = Number.parseInt(isoMatch[3]!, 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // MM/DD/YYYY or DD/MM/YYYY
  const slashMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:$|\s)/);
  if (slashMatch) {
    let a = Number.parseInt(slashMatch[1]!, 10);
    let b = Number.parseInt(slashMatch[2]!, 10);
    let y = Number.parseInt(slashMatch[3]!, 10);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    if (a > 12 && b <= 12) {
      const tmp = a;
      a = b;
      b = tmp;
    }
    if (a >= 1 && a <= 12 && b >= 1 && b <= 31) {
      return `${y}-${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
    }
    return null;
  }

  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

/**
 * Automatically detect standard bank CSV header columns.
 */
export function detectCsvColumnMapping(headers: readonly string[]): CsvColumnMapping {
  const lower = headers.map((h) => h.trim().toLowerCase());

  const find = (patterns: RegExp[]): number => {
    for (const pat of patterns) {
      const idx = lower.findIndex((h) => pat.test(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const dateCol = find([/^date$/, /transaction\s*date/, /post.*date/, /booking.*date/, /date/]);
  const descriptionCol = find([/^description$/, /merchant/, /payee/, /memo/, /name/, /details/, /narrative/]);
  const amountCol = find([/^amount$/, /value/, /total/, /sum/]);
  const debitCol = find([/^debit$/, /withdrawal/, /outflow/, /charge/, /paid\s*out/]);
  const creditCol = find([/^credit$/, /deposit/, /inflow/, /paid\s*in/]);
  const categoryCol = find([/^category$/, /envelope/, /group/]);
  const typeCol = find([/^type$/, /kind/, /direction/]);
  const tagsCol = find([/^tags?$/, /labels?/]);

  return {
    dateCol: dateCol !== -1 ? dateCol : 0,
    descriptionCol: descriptionCol !== -1 ? descriptionCol : Math.min(1, Math.max(0, headers.length - 1)),
    amountCol: amountCol !== -1 ? amountCol : debitCol === -1 ? Math.min(2, Math.max(0, headers.length - 1)) : -1,
    debitCol,
    creditCol,
    categoryCol,
    typeCol,
    tagsCol
  };
}

export interface CsvImportResult {
  transactions: Transaction[];
  skippedRows: number;
  errors: string[];
}

export function importTransactionsFromCsv(
  rows: readonly (readonly string[])[],
  mapping: CsvColumnMapping,
  envelopes: readonly CategoryEnvelope[],
  options: {
    hasHeader?: boolean;
    fallbackCategoryId: string;
    rules?: readonly CategorizationRule[];
    defaultAccountId?: string;
  }
): CsvImportResult {
  const startRow = options.hasHeader !== false ? 1 : 0;
  const transactions: Transaction[] = [];
  const errors: string[] = [];
  let skippedRows = 0;

  const envelopeByName = new Map(envelopes.map((e) => [e.name.trim().toLowerCase(), e.id]));
  const envelopeById = new Set(envelopes.map((e) => e.id));

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i]!;
    const rawDate = mapping.dateCol >= 0 ? row[mapping.dateCol] ?? '' : '';
    const date = normalizeDate(rawDate);
    if (!date) {
      skippedRows++;
      errors.push(`Row ${i + 1}: unrecognized date "${rawDate}"`);
      continue;
    }

    const description =
      (mapping.descriptionCol >= 0 ? row[mapping.descriptionCol] ?? '' : '')
        .replace(/\r?\n/g, ' ')
        .trim() || 'Imported Transaction';

    let signedCents = 0;
    if (mapping.debitCol >= 0 || mapping.creditCol >= 0) {
      const debitRaw = mapping.debitCol >= 0 ? row[mapping.debitCol] ?? '' : '';
      const creditRaw = mapping.creditCol >= 0 ? row[mapping.creditCol] ?? '' : '';
      const debit = Math.abs(parseMoneyInput(debitRaw));
      const credit = Math.abs(parseMoneyInput(creditRaw));
      signedCents = credit - debit;
    } else if (mapping.amountCol >= 0) {
      signedCents = parseMoneyInput(row[mapping.amountCol] ?? '');
    }

    if (signedCents === 0) {
      skippedRows++;
      continue;
    }

    let type: TransactionType = signedCents > 0 ? 'income' : 'expense';
    if (mapping.typeCol >= 0) {
      const rawType = (row[mapping.typeCol] ?? '').trim().toLowerCase();
      if (rawType === 'income' || rawType === 'credit' || rawType === 'inflow') {
        type = 'income';
      } else if (rawType === 'expense' || rawType === 'debit' || rawType === 'outflow') {
        type = 'expense';
      }
    }

    let categoryId = options.fallbackCategoryId;
    let matchedExplicitCategory = false;
    if (mapping.categoryCol >= 0) {
      const rawCat = (row[mapping.categoryCol] ?? '').trim();
      const lowerCat = rawCat.toLowerCase();
      if (envelopeById.has(rawCat)) {
        categoryId = rawCat;
        matchedExplicitCategory = true;
      } else if (envelopeByName.has(lowerCat)) {
        categoryId = envelopeByName.get(lowerCat)!;
        matchedExplicitCategory = true;
      }
    }

    let accountId = options.defaultAccountId;
    if (!matchedExplicitCategory && type === 'expense' && options.rules && options.rules.length > 0) {
      const ruleHit = matchCategorizationRule(description, options.rules, envelopes);
      if (ruleHit) {
        categoryId = ruleHit.categoryId;
        if (ruleHit.accountId) accountId = ruleHit.accountId;
      }
    }

    const tags =
      mapping.tagsCol >= 0
        ? (row[mapping.tagsCol] ?? '')
            .split(/[;|]/)
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    transactions.push({
      id: `tx_csv_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
      date,
      description,
      amountCents: Math.abs(signedCents),
      type,
      categoryId: type === 'income' ? 'income' : categoryId,
      ...(accountId ? { accountId } : {}),
      tags
    });
  }

  return { transactions, skippedRows, errors };
}

export function exportTransactionsToCsv(
  transactions: readonly Transaction[],
  envelopes: readonly CategoryEnvelope[],
  accounts: readonly Account[] = []
): string {
  const envMap = new Map(envelopes.map((e) => [e.id, e.name]));
  const acctMap = new Map(accounts.map((a) => [a.id, a.name]));
  const header = ['Date', 'Description', 'Type', 'Amount', 'Category', 'Tags', 'Notes', 'Account'];
  const rows: string[][] = [header];

  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  for (const tx of sorted) {
    const signedAmount =
      tx.type === 'expense'
        ? `-${centsToInputValue(tx.amountCents)}`
        : centsToInputValue(tx.amountCents);
    rows.push([
      tx.date,
      sanitizeFormulaCell(tx.description, true),
      tx.type,
      signedAmount,
      sanitizeFormulaCell(tx.type === 'income' ? 'Income' : envMap.get(tx.categoryId) ?? tx.categoryId, true),
      sanitizeFormulaCell(tx.tags.join('; '), true),
      sanitizeFormulaCell(tx.notes ?? '', true),
      sanitizeFormulaCell(tx.accountId ? acctMap.get(tx.accountId) ?? tx.accountId : 'Checking', true)
    ]);
  }

  return serializeCsv(rows);
}
