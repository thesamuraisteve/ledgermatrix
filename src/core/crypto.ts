import type { WorkspaceState } from '../types.js';
import { createDefaultAccounts, createDefaultCategorizationRules } from '../engines/accounts.js';

export interface EncryptedWorkspaceEnvelope {
  format: 'ledgermatrix-encrypted-v1';
  salt: string;
  iv: string;
  ciphertext: string;
  iterations: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptWorkspace(state: WorkspaceState, password: string): Promise<string> {
  if (!password || password.length < 4) {
    throw new Error('Passphrase must be at least 4 characters.');
  }
  const iterations = 120_000;
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations);

  const plaintext = new TextEncoder().encode(JSON.stringify(state));
  const encryptedBuf = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plaintext
  );

  const envelope: EncryptedWorkspaceEnvelope = {
    format: 'ledgermatrix-encrypted-v1',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
    iterations
  };

  return JSON.stringify(envelope, null, 2);
}

export function isEncryptedBackup(rawJson: string): boolean {
  try {
    const parsed = JSON.parse(rawJson) as Partial<EncryptedWorkspaceEnvelope>;
    return parsed?.format === 'ledgermatrix-encrypted-v1';
  } catch {
    return false;
  }
}

export async function decryptWorkspace(rawJson: string, password: string): Promise<WorkspaceState> {
  const parsed = JSON.parse(rawJson) as Partial<EncryptedWorkspaceEnvelope>;
  if (
    parsed.format !== 'ledgermatrix-encrypted-v1' ||
    !parsed.salt ||
    !parsed.iv ||
    !parsed.ciphertext
  ) {
    throw new Error('Invalid encrypted LedgerMatrix backup file.');
  }

  const salt = base64ToBytes(parsed.salt);
  const iv = base64ToBytes(parsed.iv);
  const ciphertext = base64ToBytes(parsed.ciphertext);
  const key = await deriveKey(password, salt, parsed.iterations ?? 120_000);

  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    );
  } catch {
    throw new Error('Incorrect passphrase or corrupted encrypted backup.');
  }

  const decoded = new TextDecoder().decode(plainBuf);
  return parsePlainWorkspaceBackup(decoded);
}

export function parsePlainWorkspaceBackup(rawJson: string): WorkspaceState {
  const parsed = JSON.parse(rawJson) as Partial<WorkspaceState>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.settings ||
    !Array.isArray(parsed.envelopes) ||
    !Array.isArray(parsed.transactions)
  ) {
    throw new Error('Invalid LedgerMatrix workspace JSON structure.');
  }

  return {
    version: typeof parsed.version === 'number' ? Math.max(2, parsed.version) : 2,
    settings: {
      currency: parsed.settings.currency ?? 'USD',
      theme: parsed.settings.theme ?? 'dark',
      activeMonth: parsed.settings.activeMonth ?? new Date().toISOString().slice(0, 7),
      extraDebtPaymentCents: Math.round(parsed.settings.extraDebtPaymentCents ?? 0)
    },
    accounts:
      Array.isArray(parsed.accounts) && parsed.accounts.length > 0
        ? parsed.accounts
        : createDefaultAccounts({ zeroBalance: true }),
    rules: Array.isArray(parsed.rules) ? parsed.rules : createDefaultCategorizationRules(),
    envelopes: parsed.envelopes,
    transactions: parsed.transactions,
    recurringTemplates: Array.isArray(parsed.recurringTemplates) ? parsed.recurringTemplates : [],
    debts: Array.isArray(parsed.debts) ? parsed.debts : [],
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    forecast: {
      liquidCashCents: 0,
      investmentBalanceCents: 0,
      savingsRatePct: 20,
      annualReturnPct: 7,
      investmentAllocationPct: 70,
      targetRunwayMonths: 6,
      horizonYears: 20,
      inflationPct: 2.5,
      safeWithdrawalRatePct: 4.0,
      ...(parsed.forecast ?? {})
    }
  };
}
