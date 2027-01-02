import type { WorkspaceState } from '../types.js';
import { createEmptyWorkspace } from './sampleData.js';

export const STORAGE_KEY = 'ledgermatrix:workspace:v1';

export function loadWorkspace(): WorkspaceState {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyWorkspace();
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.envelopes)) {
      return createEmptyWorkspace();
    }
    const fallback = createEmptyWorkspace();
    return {
      version: Math.max(2, parsed.version ?? 2),
      settings: { ...fallback.settings, ...parsed.settings },
      accounts: Array.isArray(parsed.accounts) && parsed.accounts.length > 0
        ? parsed.accounts
        : fallback.accounts,
      rules: Array.isArray(parsed.rules) ? parsed.rules : fallback.rules,
      envelopes: parsed.envelopes.length > 0 ? parsed.envelopes : fallback.envelopes,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      recurringTemplates: Array.isArray(parsed.recurringTemplates) ? parsed.recurringTemplates : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      forecast: { ...fallback.forecast, ...(parsed.forecast ?? {}) }
    };
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveWorkspace(state: WorkspaceState): boolean {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearWorkspaceStorage(): void {
  try {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors in restricted environments
  }
}
