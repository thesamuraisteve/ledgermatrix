import { describe, expect, it } from 'vitest';
import type { RecurringTemplate } from '../src/types.js';
import { countUnpostedRecurring, postRecurringForMonth } from '../src/core/recurring.js';
import {
  decryptWorkspace,
  encryptWorkspace,
  isEncryptedBackup,
  parsePlainWorkspaceBackup
} from '../src/core/crypto.js';
import { createRealisticDemoWorkspace } from '../src/core/sampleData.js';
import { dollarsToCents } from '../src/core/money.js';

describe('recurring templates & encrypted workspace backup', () => {
  it('posts recurring templates idempotently per month and skips inactive templates', () => {
    const templates: RecurringTemplate[] = [
      {
        id: 't1',
        name: 'Apartment Rent',
        amountCents: dollarsToCents(1800),
        type: 'expense',
        categoryId: 'housing',
        dayOfMonth: 1,
        tags: ['rent'],
        active: true,
        postedMonths: []
      },
      {
        id: 't2',
        name: 'Paused Subscription',
        amountCents: dollarsToCents(15),
        type: 'expense',
        categoryId: 'fun',
        dayOfMonth: 12,
        tags: [],
        active: false,
        postedMonths: []
      }
    ];

    expect(countUnpostedRecurring(templates, '2026-04')).toBe(1);

    const first = postRecurringForMonth(templates, '2026-04');
    expect(first.createdTransactions).toHaveLength(1);
    expect(first.createdTransactions[0]!.date).toBe('2026-04-01');
    expect(first.createdTransactions[0]!.tags).toContain('recurring');
    expect(countUnpostedRecurring(first.updatedTemplates, '2026-04')).toBe(0);

    // Calling again for the same month creates 0 duplicates
    const second = postRecurringForMonth(first.updatedTemplates, '2026-04');
    expect(second.createdTransactions).toHaveLength(0);

    // Calling for next month posts fresh transaction
    const nextMonth = postRecurringForMonth(first.updatedTemplates, '2026-05');
    expect(nextMonth.createdTransactions).toHaveLength(1);
    expect(nextMonth.createdTransactions[0]!.date).toBe('2026-05-01');
  });

  it('encrypts and decrypts a full workspace with Web Crypto AES-256-GCM + PBKDF2', async () => {
    const demo = createRealisticDemoWorkspace('2026-04');
    const encrypted = await encryptWorkspace(demo, 'correct-horse-battery');

    expect(isEncryptedBackup(encrypted)).toBe(true);
    expect(encrypted).not.toContain('Sapphire Rewards Card');

    const restored = await decryptWorkspace(encrypted, 'correct-horse-battery');
    expect(restored.transactions.length).toBe(demo.transactions.length);
    expect(restored.debts[0]!.name).toBe('Sapphire Rewards Card');

    await expect(decryptWorkspace(encrypted, 'wrong-passphrase')).rejects.toThrow();
  });

  it('validates plain JSON backups and rejects malformed payloads', () => {
    const demo = createRealisticDemoWorkspace('2026-04');
    const restored = parsePlainWorkspaceBackup(JSON.stringify(demo));
    expect(restored.envelopes.length).toBe(demo.envelopes.length);
    expect(() => parsePlainWorkspaceBackup('{"broken":true}')).toThrow();
  });
});
