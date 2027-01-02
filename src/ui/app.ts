import type {
  Account,
  CategorizationRule,
  CategoryEnvelope,
  CsvColumnMapping,
  CurrencyCode,
  DebtAccount,
  RecurringCadence,
  RecurringTemplate,
  SavingsGoal,
  TabId,
  Transaction,
  WorkspaceState
} from '../types.js';
import {
  computeCashFlowSeries,
  computeMonthlyBudgetSnapshot,
  computeSpendingBreakdown,
  formatMonthLabel,
  getMonthFromDate,
  shiftMonth
} from '../core/budget.js';
import { compareDebtStrategies } from '../core/debt.js';
import {
  computeEmergencyRunway,
  computeFireProjection,
  computeGoalProgress
} from '../engines/forecast.js';
import {
  computeAnnualizedCents,
  computeSubscriptionRadar,
  countUnpostedRecurring,
  getScheduledDaysInMonth,
  normalizeCadence,
  postRecurringForMonth
} from '../engines/recurring.js';
import {
  ACCOUNT_TYPE_LABELS,
  DEFAULT_ACCOUNT_ID,
  computeAccountBalances,
  createDefaultAccounts,
  createDefaultCategorizationRules,
  matchCategorizationRule
} from '../engines/accounts.js';
import {
  detectCsvColumnMapping,
  exportTransactionsToCsv,
  importTransactionsFromCsv,
  parseCsv
} from '../core/csv.js';
import {
  decryptWorkspace,
  encryptWorkspace,
  isEncryptedBackup,
  parsePlainWorkspaceBackup
} from '../core/crypto.js';
import {
  CURRENCY_LIST,
  centsToInputValue,
  formatMoney,
  parseMoneyInput,
  sumCents
} from '../core/money.js';
import { createEmptyWorkspace, createRealisticDemoWorkspace } from '../core/sampleData.js';
import { loadWorkspace, saveWorkspace } from '../core/storage.js';
import {
  renderCashFlowBarChart,
  renderDebtComparisonChart,
  renderFireProjectionChart,
  renderSpendingDonutChart
} from '../charts/svgCharts.js';

const MONTH_OPTIONS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

interface FilterState {
  search: string;
  category: string;
  account: string;
  type: 'all' | 'income' | 'expense';
  monthScope: 'active' | 'all';
  tag: string;
}

interface CsvWizardState {
  rows: string[][];
  hasHeader: boolean;
  mapping: CsvColumnMapping;
  fileName: string;
}

interface TxModalState {
  open: boolean;
  editingId: string | null;
  defaultType?: 'expense' | 'income';
  manualCategorySelected: boolean;
  autoMatchedHint: string | null;
}

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  shortcut?: string;
  keywords: string;
  run: () => void;
}

interface CommandPaletteState {
  open: boolean;
  query: string;
  selectedIndex: number;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'ok' | 'err';
  undoSnapshot?: WorkspaceState;
}

const TOAST_DURATION_MS = 3400;

export class LedgerMatrixApp {
  private root: HTMLElement;
  private tooltipEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private state: WorkspaceState;
  private activeTab: TabId = 'overview';
  private filters: FilterState = {
    search: '',
    category: '',
    account: '',
    type: 'all',
    monthScope: 'active',
    tag: ''
  };
  private csvWizard: CsvWizardState | null = null;
  private txModal: TxModalState = {
    open: false,
    editingId: null,
    manualCategorySelected: false,
    autoMatchedHint: null
  };
  private cmdPalette: CommandPaletteState = {
    open: false,
    query: '',
    selectedIndex: 0
  };
  private toast: ToastState | null = null;
  private toastTimer: number | null = null;
  private toastSeq = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = loadWorkspace();
    this.ensureV2Defaults();
    this.applyTheme();
    this.tooltipEl = document.createElement('div');
    this.tooltipEl.className = 'floating-tooltip';
    document.body.appendChild(this.tooltipEl);
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast-container';
    this.toastEl.setAttribute('role', 'status');
    this.toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.toastEl);
    this.bindGlobalEvents();
    this.render();
  }

  private ensureV2Defaults(): void {
    if (!this.state.accounts || this.state.accounts.length === 0) {
      this.state.accounts = createDefaultAccounts({ zeroBalance: true });
    }
    if (!this.state.rules) {
      this.state.rules = createDefaultCategorizationRules();
    }
    if (typeof this.state.forecast.horizonYears !== 'number') {
      this.state.forecast.horizonYears = 20;
    }
    if (typeof this.state.forecast.inflationPct !== 'number') {
      this.state.forecast.inflationPct = 2.5;
    }
    if (typeof this.state.forecast.safeWithdrawalRatePct !== 'number') {
      this.state.forecast.safeWithdrawalRatePct = 4.0;
    }
  }

  private getAccounts(): Account[] {
    return this.state.accounts && this.state.accounts.length > 0
      ? this.state.accounts
      : createDefaultAccounts({ zeroBalance: true });
  }

  private getRules(): CategorizationRule[] {
    return this.state.rules ?? [];
  }

  private applyTheme(): void {
    document.documentElement.dataset.theme = this.state.settings.theme;
  }

  private persist(): void {
    saveWorkspace(this.state);
  }

  private cloneState(): WorkspaceState {
    return JSON.parse(JSON.stringify(this.state)) as WorkspaceState;
  }

  private clearToastTimer(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  private dismissToast(): void {
    this.clearToastTimer();
    this.toast = null;
    this.renderToast();
  }

  private showToast(message: string, tone: 'ok' | 'err' = 'ok', undoSnapshot?: WorkspaceState): void {
    this.clearToastTimer();
    const id = ++this.toastSeq;
    this.toast = { id, message, tone, undoSnapshot };
    this.render();
    this.renderToast();
    this.toastTimer = window.setTimeout(() => {
      if (this.toast?.id === id) {
        this.toast = null;
        this.toastTimer = null;
        this.renderToast();
      }
    }, TOAST_DURATION_MS);
  }

  private openTxModal(editingId: string | null = null, defaultType: 'expense' | 'income' = 'expense'): void {
    this.cmdPalette.open = false;
    this.txModal = {
      open: true,
      editingId,
      defaultType,
      manualCategorySelected: editingId !== null,
      autoMatchedHint: null
    };
    this.render();
    window.setTimeout(() => {
      this.root.querySelector<HTMLInputElement>('#modal-tx-desc')?.focus();
    }, 0);
  }

  private closeTxModal(): void {
    if (!this.txModal.open) return;
    this.txModal = {
      open: false,
      editingId: null,
      manualCategorySelected: false,
      autoMatchedHint: null
    };
    this.render();
  }

  private openCommandPalette(): void {
    this.txModal.open = false;
    this.cmdPalette = { open: true, query: '', selectedIndex: 0 };
    this.render();
    window.setTimeout(() => {
      this.root.querySelector<HTMLInputElement>('#cmd-palette-input')?.focus();
    }, 0);
  }

  private closeCommandPalette(): void {
    if (!this.cmdPalette.open) return;
    this.cmdPalette = { open: false, query: '', selectedIndex: 0 };
    this.render();
  }

  private getCommands(): CommandItem[] {
    const activeMonth = this.state.settings.activeMonth;
    const unposted = countUnpostedRecurring(this.state.recurringTemplates, activeMonth);
    const commands: CommandItem[] = [
      {
        id: 'cmd-add-tx',
        title: 'Add Transaction',
        subtitle: 'Open quick-add modal with smart keyword auto-categorization',
        shortcut: 'N',
        keywords: 'add new transaction expense income spend log',
        run: () => this.openTxModal(null, 'expense')
      },
      {
        id: 'cmd-log-recurring',
        title: 'Log Recurring Bill / Subscription',
        subtitle: 'Jump to Bills & Radar to add a monthly, biweekly, or annual bill',
        keywords: 'recurring bill subscription netflix rent gym radar log',
        run: () => {
          this.activeTab = 'recurring';
          this.closeCommandPalette();
          window.setTimeout(() => {
            this.root.querySelector<HTMLInputElement>('#recurring-name-input')?.focus();
          }, 0);
        }
      },
      {
        id: 'cmd-post-due-bills',
        title: `Post Due Bills to Ledger (${unposted} pending)`,
        subtitle: `1-click post all active bills due in ${formatMonthLabel(activeMonth, true)}`,
        keywords: 'post due bills recurring ledger pay',
        run: () => {
          this.closeCommandPalette();
          this.postDueBills();
        }
      },
      {
        id: 'cmd-load-sample',
        title: 'Load Sample Budget (6-Month v2.0 Dataset)',
        subtitle: 'Populate accounts, subscriptions, debts, and FIRE trajectory',
        keywords: 'load sample demo budget example data',
        run: () => {
          this.closeCommandPalette();
          this.loadSampleWorkspace();
        }
      },
      {
        id: 'cmd-export-encrypted',
        title: 'Export Encrypted Backup (AES-256-GCM)',
        subtitle: 'Open Import & Backup and focus encryption passphrase',
        keywords: 'export encrypted backup security password json',
        run: () => {
          this.activeTab = 'data';
          this.closeCommandPalette();
          window.setTimeout(() => {
            this.root.querySelector<HTMLInputElement>('#backup-passphrase')?.focus();
          }, 0);
        }
      },
      {
        id: 'cmd-export-csv',
        title: 'Export Transactions CSV',
        subtitle: 'Download all ledger transactions with accounts & categories',
        keywords: 'export csv download spreadsheet',
        run: () => {
          this.closeCommandPalette();
          const csv = exportTransactionsToCsv(
            this.state.transactions,
            this.state.envelopes,
            this.getAccounts()
          );
          downloadTextFile(
            `ledgermatrix-transactions-${this.state.settings.activeMonth}.csv`,
            csv,
            'text/csv;charset=utf-8'
          );
          this.showToast('Exported transactions CSV.');
        }
      },
      {
        id: 'cmd-toggle-theme',
        title: `Switch to ${this.state.settings.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        subtitle: 'Toggle crisp dark / light color-scheme theme',
        keywords: 'theme dark light mode appearance',
        run: () => {
          this.state.settings.theme = this.state.settings.theme === 'dark' ? 'light' : 'dark';
          this.applyTheme();
          this.persist();
          this.closeCommandPalette();
        }
      },
      {
        id: 'cmd-tab-fire',
        title: 'Open FIRE & Net-Worth Simulator',
        subtitle: 'Simulate 1-30 year Coast-FIRE, inflation, SWR & milestones',
        keywords: 'fire forecast net worth retirement coast swr inflation',
        run: () => {
          this.activeTab = 'forecast';
          this.closeCommandPalette();
        }
      },
      {
        id: 'cmd-tab-debt',
        title: 'Open Debt Snowball vs Avalanche Simulator',
        subtitle: 'Compare payoff dates and interest savings',
        keywords: 'debt snowball avalanche loan credit card payoff',
        run: () => {
          this.activeTab = 'debt';
          this.closeCommandPalette();
        }
      },
      {
        id: 'cmd-tab-budget',
        title: 'Open Zero-Based Budget Envelopes',
        subtitle: 'Allocate monthly income and configure rollovers',
        keywords: 'budget envelope rollover allocation assign',
        run: () => {
          this.activeTab = 'budget';
          this.closeCommandPalette();
        }
      },
      {
        id: 'cmd-reset-blank',
        title: 'Reset to Blank $0.00 Workspace',
        subtitle: 'Start fresh with undoable toast safety net',
        keywords: 'reset blank empty clear wipe',
        run: () => {
          this.closeCommandPalette();
          const snap = this.cloneState();
          const currentTheme = this.state.settings.theme;
          const currentCurrency = this.state.settings.currency;
          this.state = createEmptyWorkspace(this.state.settings.activeMonth);
          this.state.settings.theme = currentTheme;
          this.state.settings.currency = currentCurrency;
          this.persist();
          this.showToast('Workspace reset to blank slate.', 'ok', snap);
        }
      }
    ];

    for (const cur of CURRENCY_LIST) {
      commands.push({
        id: `cmd-cur-${cur.code}`,
        title: `Switch Currency to ${cur.label}`,
        subtitle:
          this.state.settings.currency === cur.code
            ? 'Currently active currency'
            : `Display all amounts in ${cur.code}`,
        keywords: `currency switch ${cur.code.toLowerCase()} ${cur.symbol} money`,
        run: () => {
          this.state.settings.currency = cur.code;
          this.persist();
          this.closeCommandPalette();
          this.showToast(`Switched display currency to ${cur.label}.`);
        }
      });
    }

    return commands;
  }

  private getFilteredCommands(): CommandItem[] {
    const q = this.cmdPalette.query.trim().toLowerCase();
    const all = this.getCommands();
    if (!q) return all;
    return all.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.includes(q)
    );
  }

  private postDueBills(): void {
    const res = postRecurringForMonth(
      this.state.recurringTemplates,
      this.state.settings.activeMonth
    );
    if (res.createdTransactions.length === 0) {
      this.showToast('All due recurring bills are already posted for this month.');
      return;
    }
    this.state.transactions = [...res.createdTransactions, ...this.state.transactions];
    this.state.recurringTemplates = res.updatedTemplates;
    this.persist();
    this.showToast(`Posted ${res.createdTransactions.length} due recurring transaction(s) to ledger.`);
  }

  private loadSampleWorkspace(): void {
    const currentTheme = this.state.settings.theme;
    const currentCurrency = this.state.settings.currency;
    this.state = createRealisticDemoWorkspace(this.state.settings.activeMonth);
    this.state.settings.theme = currentTheme;
    this.state.settings.currency = currentCurrency;
    this.persist();
    this.showToast('Loaded 6-month v2.0 sample budget (accounts, subscriptions & FIRE data).');
  }

  private bindGlobalEvents(): void {
    window.addEventListener('keydown', (e) => {
      // Ctrl+K or Cmd+K opens/toggles Command Palette from anywhere
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.cmdPalette.open) this.closeCommandPalette();
        else this.openCommandPalette();
        return;
      }

      if (this.cmdPalette.open) {
        const filtered = this.getFilteredCommands();
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeCommandPalette();
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (filtered.length > 0) {
            this.cmdPalette.selectedIndex = (this.cmdPalette.selectedIndex + 1) % filtered.length;
            this.renderWithFocusPreservation('cmd-palette-search', null);
          }
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (filtered.length > 0) {
            this.cmdPalette.selectedIndex =
              (this.cmdPalette.selectedIndex - 1 + filtered.length) % filtered.length;
            this.renderWithFocusPreservation('cmd-palette-search', null);
          }
          return;
        }
        if (e.key === 'Enter') {
          const item = filtered[this.cmdPalette.selectedIndex];
          if (item) {
            e.preventDefault();
            item.run();
          }
          return;
        }
        return;
      }

      if (e.key === 'Escape' && this.txModal.open) {
        e.preventDefault();
        this.closeTxModal();
        return;
      }

      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isTyping =
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'select' ||
        (document.activeElement as HTMLElement | null)?.isContentEditable;

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        this.openTxModal(null);
      } else if (e.key === '/') {
        e.preventDefault();
        this.activeTab = 'transactions';
        this.render();
        this.root.querySelector<HTMLInputElement>('[data-bind="filter-search"]')?.focus();
      }
    });

    this.root.addEventListener('mousemove', (e) => {
      const target = e.target as HTMLElement | null;
      const tipHost = target?.closest<HTMLElement>('[data-tooltip]');
      if (tipHost?.dataset.tooltip) {
        this.tooltipEl.textContent = tipHost.dataset.tooltip;
        this.tooltipEl.style.left = `${Math.min(window.innerWidth - 330, e.clientX)}px`;
        this.tooltipEl.style.top = `${Math.max(48, e.clientY)}px`;
        this.tooltipEl.classList.add('is-visible');
      } else {
        this.tooltipEl.classList.remove('is-visible');
      }
    });

    this.root.addEventListener('mouseleave', () => {
      this.tooltipEl.classList.remove('is-visible');
    });

    this.toastEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      const actionEl = target?.closest<HTMLElement>('[data-action]');
      if (actionEl) {
        void this.handleAction(actionEl.dataset.action!, actionEl);
      }
    });

    this.root.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.classList.contains('modal-backdrop')) {
        if (this.cmdPalette.open) this.closeCommandPalette();
        if (this.txModal.open) this.closeTxModal();
        return;
      }

      const cmdItem = target.closest<HTMLElement>('[data-cmd-id]');
      if (cmdItem) {
        const cmdId = cmdItem.dataset.cmdId;
        const found = this.getCommands().find((c) => c.id === cmdId);
        if (found) found.run();
        return;
      }

      const tabBtn = target.closest<HTMLElement>('[data-tab]');
      if (tabBtn) {
        this.activeTab = tabBtn.dataset.tab as TabId;
        this.render();
        return;
      }

      const filterCat = target.closest<HTMLElement>('[data-filter-category]');
      if (filterCat) {
        const catId = filterCat.dataset.filterCategory || '';
        this.filters.category = this.filters.category === catId ? '' : catId;
        this.activeTab = 'transactions';
        this.render();
        return;
      }

      const filterAcct = target.closest<HTMLElement>('[data-filter-account]');
      if (filterAcct) {
        const acctId = filterAcct.dataset.filterAccount || '';
        this.filters.account = this.filters.account === acctId ? '' : acctId;
        this.activeTab = 'transactions';
        this.render();
        return;
      }

      const actionEl = target.closest<HTMLElement>('[data-action]');
      if (actionEl) {
        void this.handleAction(actionEl.dataset.action!, actionEl);
      }
    });

    this.root.addEventListener('submit', (e) => {
      const form = e.target as HTMLFormElement | null;
      if (!form?.dataset.form) return;
      e.preventDefault();
      void this.handleFormSubmit(form.dataset.form, form);
    });

    this.root.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement | HTMLSelectElement | null;
      if (!el?.dataset.bind) return;
      const liveBinds = new Set([
        'cmd-palette-search',
        'modal-tx-desc',
        'filter-search',
        'filter-tag',
        'extra-debt-slider',
        'forecast-savings-rate',
        'forecast-return-rate',
        'forecast-invest-alloc',
        'forecast-horizon-years',
        'forecast-inflation',
        'forecast-swr'
      ]);
      if (liveBinds.has(el.dataset.bind)) {
        this.handleInputChange(el.dataset.bind, el, true);
      }
    });

    this.root.addEventListener('change', (e) => {
      const el = e.target as HTMLInputElement | HTMLSelectElement | null;
      if (!el) return;
      if (el.dataset.bind) {
        this.handleInputChange(el.dataset.bind, el, false);
        return;
      }
      if (el.dataset.file === 'csv' && el instanceof HTMLInputElement && el.files?.[0]) {
        void this.handleCsvFileUpload(el.files[0]);
      }
      if (el.dataset.file === 'backup' && el instanceof HTMLInputElement && el.files?.[0]) {
        void this.handleBackupFileUpload(el.files[0]);
      }
    });
  }

  private renderWithFocusPreservation(bindKey?: string, caretPos?: number | null): void {
    this.render();
    if (!bindKey) return;
    const restored = this.root.querySelector<HTMLInputElement>(`[data-bind="${bindKey}"]`);
    if (restored) {
      restored.focus();
      if (typeof caretPos === 'number' && restored.type !== 'range') {
        restored.setSelectionRange(caretPos, caretPos);
      }
    }
  }

  private async handleAction(action: string, el: HTMLElement): Promise<void> {
    const id = el.dataset.id || '';
    switch (action) {
      case 'open-cmd-palette':
        this.openCommandPalette();
        break;
      case 'close-cmd-palette':
        this.closeCommandPalette();
        break;
      case 'toggle-theme':
        this.state.settings.theme = this.state.settings.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme();
        this.persist();
        this.render();
        break;
      case 'undo-toast':
        if (this.toast?.undoSnapshot) {
          this.state = this.toast.undoSnapshot;
          this.ensureV2Defaults();
          this.applyTheme();
          this.persist();
          this.showToast('Restored previous state.');
        }
        break;
      case 'dismiss-toast':
        this.dismissToast();
        break;
      case 'open-tx-modal':
        this.openTxModal(null, 'expense');
        break;
      case 'open-tx-modal-income':
        this.openTxModal(null, 'income');
        break;
      case 'edit-tx':
        this.openTxModal(id);
        break;
      case 'close-tx-modal':
        this.closeTxModal();
        break;
      case 'prev-month':
        this.state.settings.activeMonth = shiftMonth(this.state.settings.activeMonth, -1);
        this.persist();
        this.render();
        break;
      case 'next-month':
        this.state.settings.activeMonth = shiftMonth(this.state.settings.activeMonth, 1);
        this.persist();
        this.render();
        break;
      case 'load-demo':
        this.loadSampleWorkspace();
        break;
      case 'reset-blank': {
        const snap = this.cloneState();
        const currentTheme = this.state.settings.theme;
        const currentCurrency = this.state.settings.currency;
        this.state = createEmptyWorkspace(this.state.settings.activeMonth);
        this.state.settings.theme = currentTheme;
        this.state.settings.currency = currentCurrency;
        this.persist();
        this.showToast('Workspace reset to blank slate.', 'ok', snap);
        break;
      }
      case 'delete-tx': {
        const target = this.state.transactions.find((t) => t.id === id);
        if (!target) return;
        const snap = this.cloneState();
        this.state.transactions = this.state.transactions.filter((t) => t.id !== id);
        this.persist();
        this.showToast(`Deleted "${target.description}".`, 'ok', snap);
        break;
      }
      case 'delete-envelope': {
        const target = this.state.envelopes.find((e) => e.id === id);
        if (!target) return;
        const snap = this.cloneState();
        this.state.envelopes = this.state.envelopes.filter((e) => e.id !== id);
        this.persist();
        this.showToast(`Removed envelope "${target.name}".`, 'ok', snap);
        break;
      }
      case 'toggle-rollover':
        this.state.envelopes = this.state.envelopes.map((e) =>
          e.id === id ? { ...e, rollover: !e.rollover } : e
        );
        this.persist();
        this.render();
        break;
      case 'post-recurring':
        this.postDueBills();
        break;
      case 'toggle-recurring-unused':
        this.state.recurringTemplates = this.state.recurringTemplates.map((r) =>
          r.id === id ? { ...r, flaggedUnused: !r.flaggedUnused } : r
        );
        this.persist();
        this.render();
        break;
      case 'toggle-recurring-active':
        this.state.recurringTemplates = this.state.recurringTemplates.map((r) =>
          r.id === id ? { ...r, active: !r.active } : r
        );
        this.persist();
        this.render();
        break;
      case 'delete-recurring': {
        const target = this.state.recurringTemplates.find((r) => r.id === id);
        if (!target) return;
        const snap = this.cloneState();
        this.state.recurringTemplates = this.state.recurringTemplates.filter((r) => r.id !== id);
        this.persist();
        this.showToast(`Removed recurring bill "${target.name}".`, 'ok', snap);
        break;
      }
      case 'toggle-rule':
        this.state.rules = this.getRules().map((r) =>
          r.id === id ? { ...r, enabled: !r.enabled } : r
        );
        this.persist();
        this.render();
        break;
      case 'delete-rule': {
        const target = this.getRules().find((r) => r.id === id);
        if (!target) return;
        const snap = this.cloneState();
        this.state.rules = this.getRules().filter((r) => r.id !== id);
        this.persist();
        this.showToast(`Removed rule "${target.keyword}".`, 'ok', snap);
        break;
      }
      case 'set-swr': {
        const swr = Number.parseFloat(el.dataset.value || '4');
        if (Number.isFinite(swr)) {
          this.state.forecast.safeWithdrawalRatePct = swr;
          this.persist();
          this.render();
        }
        break;
      }
      case 'delete-debt': {
        const target = this.state.debts.find((d) => d.id === id);
        if (!target) return;
        const snap = this.cloneState();
        this.state.debts = this.state.debts.filter((d) => d.id !== id);
        this.persist();
        this.showToast(`Removed debt "${target.name}".`, 'ok', snap);
        break;
      }
      case 'delete-goal': {
        const target = this.state.goals.find((g) => g.id === id);
        if (!target) return;
        const snap = this.cloneState();
        this.state.goals = this.state.goals.filter((g) => g.id !== id);
        this.persist();
        this.showToast(`Removed goal "${target.name}".`, 'ok', snap);
        break;
      }
      case 'clear-filters':
        this.filters = {
          search: '',
          category: '',
          account: '',
          type: 'all',
          monthScope: 'active',
          tag: ''
        };
        this.render();
        break;
      case 'export-csv': {
        const csv = exportTransactionsToCsv(
          this.state.transactions,
          this.state.envelopes,
          this.getAccounts()
        );
        downloadTextFile(
          `ledgermatrix-transactions-${this.state.settings.activeMonth}.csv`,
          csv,
          'text/csv;charset=utf-8'
        );
        this.showToast('Exported transactions CSV.');
        break;
      }
      case 'export-json': {
        const json = JSON.stringify(this.state, null, 2);
        downloadTextFile(
          `ledgermatrix-backup-${this.state.settings.activeMonth}.json`,
          json,
          'application/json'
        );
        this.showToast('Exported plain JSON workspace backup.');
        break;
      }
      case 'export-encrypted': {
        const pwInput = this.root.querySelector<HTMLInputElement>('#backup-passphrase');
        const pw = pwInput?.value.trim() || '';
        if (pw.length < 4) {
          this.showToast('Enter a passphrase (at least 4 characters) to encrypt.', 'err');
          return;
        }
        try {
          const encrypted = await encryptWorkspace(this.state, pw);
          downloadTextFile(
            `ledgermatrix-encrypted-${this.state.settings.activeMonth}.json`,
            encrypted,
            'application/json'
          );
          if (pwInput) pwInput.value = '';
          this.showToast('Exported AES-256-GCM encrypted workspace backup.');
        } catch (err) {
          this.showToast((err as Error).message, 'err');
        }
        break;
      }
      case 'confirm-csv-import': {
        if (!this.csvWizard) return;
        const fallbackCat = this.state.envelopes[0]?.id || 'groceries';
        const res = importTransactionsFromCsv(
          this.csvWizard.rows,
          this.csvWizard.mapping,
          this.state.envelopes,
          {
            hasHeader: this.csvWizard.hasHeader,
            fallbackCategoryId: fallbackCat,
            rules: this.getRules(),
            defaultAccountId: DEFAULT_ACCOUNT_ID
          }
        );
        this.state.transactions = [...res.transactions, ...this.state.transactions];
        this.csvWizard = null;
        this.persist();
        this.showToast(
          `Imported ${res.transactions.length} transactions with smart rules (${res.skippedRows} skipped).`
        );
        break;
      }
      case 'cancel-csv-import':
        this.csvWizard = null;
        this.render();
        break;
    }
  }

  private handleInputChange(
    bind: string,
    el: HTMLInputElement | HTMLSelectElement,
    preserveFocus: boolean
  ): void {
    const val = el.value;
    const caret = el instanceof HTMLInputElement && el.type !== 'range' ? el.selectionStart : null;

    switch (bind) {
      case 'cmd-palette-search':
        this.cmdPalette.query = val;
        this.cmdPalette.selectedIndex = 0;
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, caret);
        return;
      case 'modal-tx-desc': {
        // Live auto-categorization in Quick-Add modal without re-rendering the whole form
        if (this.txModal.manualCategorySelected) return;
        const match = matchCategorizationRule(val, this.getRules(), this.state.envelopes);
        const hintEl = this.root.querySelector<HTMLElement>('#modal-rule-hint');
        const catSelect = this.root.querySelector<HTMLSelectElement>('#modal-tx-category');
        const acctSelect = this.root.querySelector<HTMLSelectElement>('#modal-tx-account');
        if (match) {
          const envName =
            this.state.envelopes.find((e) => e.id === match.categoryId)?.name || match.categoryId;
          if (catSelect) catSelect.value = match.categoryId;
          if (acctSelect && match.accountId) acctSelect.value = match.accountId;
          if (hintEl) {
            hintEl.textContent = `Auto-rule matched "${match.matchedTerm}" → ${envName}`;
            hintEl.classList.add('is-visible');
          }
        } else if (hintEl) {
          hintEl.textContent = '';
          hintEl.classList.remove('is-visible');
        }
        return;
      }
      case 'modal-tx-category':
        this.txModal.manualCategorySelected = true;
        return;
      case 'currency-select':
        this.state.settings.currency = val as CurrencyCode;
        this.persist();
        this.render();
        return;
      case 'filter-search':
        this.filters.search = val;
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, caret);
        return;
      case 'filter-category':
        this.filters.category = val;
        this.render();
        return;
      case 'filter-account':
        this.filters.account = val;
        this.render();
        return;
      case 'filter-type':
        this.filters.type = val as FilterState['type'];
        this.render();
        return;
      case 'filter-scope':
        this.filters.monthScope = val as FilterState['monthScope'];
        this.render();
        return;
      case 'filter-tag':
        this.filters.tag = val;
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, caret);
        return;
      case 'envelope-budget': {
        const envId = el.dataset.id;
        if (!envId) return;
        const cents = Math.max(0, parseMoneyInput(val));
        const activeMonth = this.state.settings.activeMonth;
        this.state.envelopes = this.state.envelopes.map((env) => {
          if (env.id !== envId) return env;
          return {
            ...env,
            monthlyBudgetCents: cents,
            monthlyOverrides: { ...(env.monthlyOverrides ?? {}), [activeMonth]: cents }
          };
        });
        this.persist();
        this.render();
        return;
      }
      case 'extra-debt-slider':
        this.state.settings.extraDebtPaymentCents = Math.max(0, Math.round(Number(val) * 100));
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-savings-rate':
        this.state.forecast.savingsRatePct = Number(val);
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-return-rate':
        this.state.forecast.annualReturnPct = Number(val);
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-invest-alloc':
        this.state.forecast.investmentAllocationPct = Number(val);
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-horizon-years':
        this.state.forecast.horizonYears = Math.max(1, Math.min(30, Number(val) || 20));
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-inflation':
        this.state.forecast.inflationPct = Math.max(0, Math.min(10, Number(val) || 0));
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-swr':
        this.state.forecast.safeWithdrawalRatePct = Math.max(2.5, Math.min(6, Number(val) || 4));
        this.persist();
        this.renderWithFocusPreservation(preserveFocus ? bind : undefined, null);
        return;
      case 'forecast-cash':
        this.state.forecast.liquidCashCents = Math.max(0, parseMoneyInput(val));
        this.persist();
        this.render();
        return;
      case 'forecast-invest':
        this.state.forecast.investmentBalanceCents = Math.max(0, parseMoneyInput(val));
        this.persist();
        this.render();
        return;
      case 'forecast-runway-target':
        this.state.forecast.targetRunwayMonths = Math.max(1, Number(val) || 6);
        this.persist();
        this.render();
        return;
      case 'csv-map-date':
      case 'csv-map-desc':
      case 'csv-map-amount':
      case 'csv-map-debit':
      case 'csv-map-credit':
      case 'csv-map-category':
      case 'csv-map-type':
        if (this.csvWizard) {
          const col = Number(val);
          if (bind === 'csv-map-date') this.csvWizard.mapping.dateCol = col;
          if (bind === 'csv-map-desc') this.csvWizard.mapping.descriptionCol = col;
          if (bind === 'csv-map-amount') this.csvWizard.mapping.amountCol = col;
          if (bind === 'csv-map-debit') this.csvWizard.mapping.debitCol = col;
          if (bind === 'csv-map-credit') this.csvWizard.mapping.creditCol = col;
          if (bind === 'csv-map-category') this.csvWizard.mapping.categoryCol = col;
          if (bind === 'csv-map-type') this.csvWizard.mapping.typeCol = col;
          this.render();
        }
        return;
    }
  }

  private async handleFormSubmit(formName: string, form: HTMLFormElement): Promise<void> {
    const fd = new FormData(form);
    const str = (k: string) => String(fd.get(k) || '').trim();

    if (formName === 'add-tx' || formName === 'modal-tx') {
      const amountCents = Math.abs(parseMoneyInput(str('amount')));
      if (amountCents <= 0) {
        this.showToast('Amount must be greater than zero.', 'err');
        return;
      }
      const type = str('type') === 'income' ? 'income' : 'expense';
      const editingId = str('editingId');
      const description = str('description') || 'Untitled Transaction';
      let categoryId = str('categoryId') || this.state.envelopes[0]?.id || 'groceries';
      let accountId = str('accountId') || DEFAULT_ACCOUNT_ID;

      // Apply smart rule if adding a new expense and user didn't manually override category
      if (!editingId && type === 'expense' && !this.txModal.manualCategorySelected) {
        const hit = matchCategorizationRule(description, this.getRules(), this.state.envelopes);
        if (hit) {
          categoryId = hit.categoryId;
          if (hit.accountId && !str('accountId')) accountId = hit.accountId;
        }
      }

      const payload: Transaction = {
        id: editingId || `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: str('date') || `${this.state.settings.activeMonth}-15`,
        description,
        amountCents,
        type,
        categoryId: type === 'income' ? 'income' : categoryId,
        accountId,
        tags: str('tags')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        notes: str('notes') || undefined
      };

      if (editingId) {
        this.state.transactions = this.state.transactions.map((t) =>
          t.id === editingId ? payload : t
        );
      } else {
        this.state.transactions = [payload, ...this.state.transactions];
      }

      this.txModal = {
        open: false,
        editingId: null,
        manualCategorySelected: false,
        autoMatchedHint: null
      };
      this.persist();
      form.reset();
      this.showToast(editingId ? 'Transaction updated.' : 'Transaction added.');
      return;
    }

    if (formName === 'add-rule') {
      const keyword = str('keyword');
      const categoryId = str('categoryId');
      if (!keyword || !categoryId) return;
      const rule: CategorizationRule = {
        id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        keyword,
        categoryId,
        accountId: str('accountId') || undefined,
        enabled: true
      };
      this.state.rules = [rule, ...this.getRules()];
      this.persist();
      form.reset();
      this.showToast(`Added smart rule "${keyword}".`);
      return;
    }

    if (formName === 'add-envelope') {
      const name = str('name');
      if (!name) return;
      const env: CategoryEnvelope = {
        id: `env_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name,
        color: str('color') || '#10b981',
        monthlyBudgetCents: Math.max(0, parseMoneyInput(str('budget'))),
        rollover: fd.get('rollover') === 'on',
        essential: fd.get('essential') === 'on'
      };
      this.state.envelopes = [...this.state.envelopes, env];
      this.persist();
      form.reset();
      this.showToast(`Created envelope "${name}".`);
      return;
    }

    if (formName === 'add-recurring') {
      const name = str('name');
      const amountCents = Math.abs(parseMoneyInput(str('amount')));
      if (!name || amountCents <= 0) return;
      const type = str('type') === 'income' ? 'income' : 'expense';
      const cadenceRaw = str('cadence') as RecurringCadence;
      const cadence = normalizeCadence(cadenceRaw);
      const annualMonth = Math.max(1, Math.min(12, Number(str('annualMonth')) || 1));
      const isSubscription = fd.get('isSubscription') === 'on';
      const tpl: RecurringTemplate = {
        id: `rec_${Date.now()}`,
        name,
        amountCents,
        type,
        categoryId:
          type === 'income' ? 'income' : str('categoryId') || this.state.envelopes[0]?.id || 'housing',
        cadence,
        dayOfMonth: Math.max(1, Math.min(28, Number(str('day')) || 1)),
        annualMonth: cadence === 'annual' ? annualMonth : undefined,
        accountId: str('accountId') || DEFAULT_ACCOUNT_ID,
        isSubscription: type === 'expense' && isSubscription,
        flaggedUnused: false,
        tags: isSubscription ? ['subscriptions'] : [],
        active: true,
        postedMonths: []
      };
      this.state.recurringTemplates = [...this.state.recurringTemplates, tpl];
      this.persist();
      form.reset();
      this.showToast(`Added ${cadence} recurring bill "${name}".`);
      return;
    }

    if (formName === 'add-debt') {
      const name = str('name');
      const balanceCents = Math.abs(parseMoneyInput(str('balance')));
      const minPaymentCents = Math.abs(parseMoneyInput(str('minPayment')));
      const apr = Math.max(0, Number.parseFloat(str('apr')) || 0);
      if (!name || balanceCents <= 0) return;
      const debt: DebtAccount = {
        id: `debt_${Date.now()}`,
        name,
        balanceCents,
        apr,
        minPaymentCents
      };
      this.state.debts = [...this.state.debts, debt];
      this.persist();
      form.reset();
      this.showToast(`Added debt account "${name}".`);
      return;
    }

    if (formName === 'add-goal') {
      const name = str('name');
      const targetCents = Math.abs(parseMoneyInput(str('target')));
      if (!name || targetCents <= 0) return;
      const goal: SavingsGoal = {
        id: `goal_${Date.now()}`,
        name,
        targetCents,
        currentCents: Math.max(0, parseMoneyInput(str('current'))),
        monthlyContributionCents: Math.max(0, parseMoneyInput(str('monthly'))),
        color: str('color') || '#22d3ee'
      };
      this.state.goals = [...this.state.goals, goal];
      this.persist();
      form.reset();
      this.showToast(`Added savings goal "${name}".`);
    }
  }

  private async handleCsvFileUpload(file: File): Promise<void> {
    const text = await file.text();
    const rows = parseCsv(text);
    if (rows.length === 0) {
      this.showToast('CSV file appears empty.', 'err');
      return;
    }
    const mapping = detectCsvColumnMapping(rows[0] || []);
    this.csvWizard = {
      rows,
      hasHeader: true,
      mapping,
      fileName: file.name
    };
    this.render();
  }

  private async handleBackupFileUpload(file: File): Promise<void> {
    const text = await file.text();
    try {
      let restored: WorkspaceState;
      if (isEncryptedBackup(text)) {
        const pwInput = this.root.querySelector<HTMLInputElement>('#restore-passphrase');
        const pw = pwInput?.value.trim() || '';
        if (!pw) {
          this.showToast(
            'This backup is encrypted. Enter its passphrase first, then re-select the file.',
            'err'
          );
          return;
        }
        restored = await decryptWorkspace(text, pw);
      } else {
        restored = parsePlainWorkspaceBackup(text);
      }
      this.state = restored;
      this.ensureV2Defaults();
      this.applyTheme();
      this.persist();
      this.showToast('Workspace restored from backup.');
    } catch (err) {
      this.showToast((err as Error).message, 'err');
    }
  }

  private render(): void {
    const currency = this.state.settings.currency;
    const theme = this.state.settings.theme;
    const activeMonth = this.state.settings.activeMonth;
    const snapshot = computeMonthlyBudgetSnapshot(
      activeMonth,
      this.state.envelopes,
      this.state.transactions
    );
    const unpostedBills = countUnpostedRecurring(this.state.recurringTemplates, activeMonth);

    const tabs: Array<{ id: TabId; label: string; badge?: string }> = [
      { id: 'overview', label: 'Overview' },
      { id: 'budget', label: 'Budget Envelopes' },
      { id: 'transactions', label: `Transactions (${this.state.transactions.length})` },
      {
        id: 'recurring',
        label: 'Bills & Radar',
        badge: unpostedBills > 0 ? String(unpostedBills) : undefined
      },
      { id: 'debt', label: 'Debt Simulator' },
      { id: 'forecast', label: 'FIRE & Forecast' },
      { id: 'data', label: 'Import & Backup' }
    ];

    let tabBody = '';
    if (this.activeTab === 'overview') tabBody = this.renderOverviewTab(snapshot);
    else if (this.activeTab === 'budget') tabBody = this.renderBudgetTab(snapshot);
    else if (this.activeTab === 'transactions') tabBody = this.renderTransactionsTab();
    else if (this.activeTab === 'recurring') tabBody = this.renderRecurringTab();
    else if (this.activeTab === 'debt') tabBody = this.renderDebtTab();
    else if (this.activeTab === 'forecast') tabBody = this.renderForecastTab(snapshot);
    else if (this.activeTab === 'data') tabBody = this.renderDataTab();

    this.root.innerHTML = `
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand">
            <div class="brand-mark">LM</div>
            <div>
              <div class="brand-title">LedgerMatrix <span class="version-pill">v2.0</span></div>
              <span class="brand-sub">100% Local-First Personal Finance Command Center</span>
            </div>
          </div>
          <div class="topbar-controls">
            <div class="month-switcher">
              <button type="button" class="btn btn-ghost btn-icon" data-action="prev-month" title="Previous Month" aria-label="Previous Month">&larr;</button>
              <span class="month-label tabular">${esc(formatMonthLabel(activeMonth, true))}</span>
              <button type="button" class="btn btn-ghost btn-icon" data-action="next-month" title="Next Month" aria-label="Next Month">&rarr;</button>
            </div>
            <select class="compact-select" data-bind="currency-select" aria-label="Currency">
              ${CURRENCY_LIST.map(
                (c) => `<option value="${c.code}" ${c.code === currency ? 'selected' : ''}>${esc(c.label)}</option>`
              ).join('')}
            </select>
            <button type="button" class="btn btn-sm cmd-trigger-btn" data-action="open-cmd-palette" title="Command Palette (Ctrl+K)">
              Actions <kbd>Ctrl+K</kbd>
            </button>
            <button type="button" class="btn btn-sm" data-action="toggle-theme" title="Toggle Dark/Light Theme">
              ${theme === 'dark' ? '&#9728; Light' : '&#9790; Dark'}
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal" title="Quick-add transaction (Shortcut: N)">
              + Transaction <kbd>N</kbd>
            </button>
          </div>
        </div>
        <nav class="nav-tabs" aria-label="Primary Navigation">
          ${tabs
            .map(
              (t) =>
                `<button type="button" class="nav-tab ${this.activeTab === t.id ? 'is-active' : ''}" data-tab="${t.id}">
                  <span>${esc(t.label)}</span>
                  ${t.badge ? `<span class="nav-pill-badge">${esc(t.badge)}</span>` : ''}
                </button>`
            )
            .join('')}
        </nav>
      </header>

      <main class="main-container">
        ${tabBody}
      </main>

      ${this.txModal.open ? this.renderTxModal() : ''}
      ${this.cmdPalette.open ? this.renderCommandPalette() : ''}

      <footer class="footer">
        LedgerMatrix v2.0 &bull; Press <kbd>Ctrl+K</kbd> for Quick Actions, <kbd>N</kbd> to add a transaction, <kbd>/</kbd> to search &bull; 100% Private Local Storage (${esc(currency)})
      </footer>
    `;
  }

  private renderToast(): void {
    if (!this.toast) {
      this.toastEl.innerHTML = '';
      return;
    }
    this.toastEl.innerHTML = `
      <div class="toast ${this.toast.tone === 'err' ? 'is-error' : ''}">
        <span class="toast-message">${esc(this.toast.message)}</span>
        <div class="toast-actions">
          ${
            this.toast.undoSnapshot
              ? `<button type="button" class="btn btn-primary btn-sm" data-action="undo-toast">Undo</button>`
              : ''
          }
          <button type="button" class="toast-close" data-action="dismiss-toast" aria-label="Dismiss notification">&times;</button>
        </div>
      </div>
    `;
  }

  private renderCommandPalette(): string {
    const filtered = this.getFilteredCommands();
    const activeIdx = Math.min(this.cmdPalette.selectedIndex, Math.max(0, filtered.length - 1));

    return `
      <div class="modal-backdrop cmd-backdrop" role="dialog" aria-modal="true" aria-label="Command Palette">
        <div class="cmd-panel">
          <div class="cmd-search-row">
            <span class="cmd-search-icon" aria-hidden="true">&#8984;</span>
            <input
              id="cmd-palette-input"
              class="cmd-search-input"
              data-bind="cmd-palette-search"
              value="${esc(this.cmdPalette.query)}"
              placeholder="Type a command... (Add Transaction, Recurring Bill, Switch Currency, Backup)"
              autocomplete="off"
            />
            <kbd>Esc</kbd>
          </div>
          <div class="cmd-list" role="listbox">
            ${
              filtered.length === 0
                ? `<div class="cmd-empty">No matching actions for "${esc(this.cmdPalette.query)}".</div>`
                : filtered
                    .map(
                      (cmd, idx) => `
                        <button
                          type="button"
                          class="cmd-item ${idx === activeIdx ? 'is-selected' : ''}"
                          data-cmd-id="${esc(cmd.id)}"
                          role="option"
                          aria-selected="${idx === activeIdx ? 'true' : 'false'}"
                        >
                          <div class="cmd-item-copy">
                            <strong>${esc(cmd.title)}</strong>
                            <span>${esc(cmd.subtitle)}</span>
                          </div>
                          ${cmd.shortcut ? `<kbd>${esc(cmd.shortcut)}</kbd>` : '<span class="cmd-enter">&#8629;</span>'}
                        </button>
                      `
                    )
                    .join('')
            }
          </div>
          <div class="cmd-footer">
            <span><kbd>&uarr;</kbd> <kbd>&darr;</kbd> Navigate</span>
            <span><kbd>Enter</kbd> Run</span>
            <span><kbd>Esc</kbd> Close</span>
          </div>
        </div>
      </div>
    `;
  }

  private renderTxModal(): string {
    const editingTx = this.txModal.editingId
      ? this.state.transactions.find((t) => t.id === this.txModal.editingId) || null
      : null;
    const defaultDate = editingTx?.date || `${this.state.settings.activeMonth}-15`;
    const selectedType = editingTx?.type ?? this.txModal.defaultType ?? 'expense';
    const accounts = this.getAccounts();
    const selectedAccountId = editingTx?.accountId || accounts[0]?.id || DEFAULT_ACCOUNT_ID;

    return `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="${editingTx ? 'Edit Transaction' : 'Quick-Add Transaction'}">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 class="card-title">${editingTx ? 'Edit Transaction' : 'Quick-Add Transaction'}</h2>
              <p class="card-subtitle">Smart keyword rules auto-select categories as you type &bull; Esc to close</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-tx-modal">&times;</button>
          </div>
          <form data-form="modal-tx">
            <input type="hidden" name="editingId" value="${esc(editingTx?.id || '')}" />
            <div class="form-grid">
              <div class="field field-full">
                <label for="modal-tx-desc">Description / Merchant</label>
                <input
                  id="modal-tx-desc"
                  name="description"
                  data-bind="modal-tx-desc"
                  value="${esc(editingTx?.description || '')}"
                  placeholder="Uber airport ride, Woolworths, Trader Joe's, Rent..."
                  required
                />
                <div id="modal-rule-hint" class="rule-hint"></div>
              </div>
              <div class="field">
                <label>Amount</label>
                <input name="amount" value="${editingTx ? esc(centsToInputValue(editingTx.amountCents)) : ''}" placeholder="45.50" required />
              </div>
              <div class="field">
                <label>Type</label>
                <select name="type">
                  <option value="expense" ${selectedType !== 'income' ? 'selected' : ''}>Expense</option>
                  <option value="income" ${selectedType === 'income' ? 'selected' : ''}>Income</option>
                </select>
              </div>
              <div class="field">
                <label>Date</label>
                <input name="date" type="date" value="${esc(defaultDate)}" required />
              </div>
              <div class="field">
                <label>Account</label>
                <select id="modal-tx-account" name="accountId">
                  ${accounts
                    .map(
                      (a) =>
                        `<option value="${esc(a.id)}" ${selectedAccountId === a.id ? 'selected' : ''}>${esc(a.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="field field-full">
                <label>Envelope Category</label>
                <select id="modal-tx-category" name="categoryId" data-bind="modal-tx-category">
                  ${this.state.envelopes
                    .map(
                      (e) =>
                        `<option value="${esc(e.id)}" ${editingTx?.categoryId === e.id ? 'selected' : ''}>${esc(e.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="field field-full">
                <label>Tags (comma-separated)</label>
                <input name="tags" value="${esc(editingTx?.tags.join(', ') || '')}" placeholder="groceries, recurring, work" />
              </div>
              <div class="field field-full">
                <label>Notes (optional)</label>
                <input name="notes" value="${esc(editingTx?.notes || '')}" placeholder="Optional memo..." />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn" data-action="close-tx-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">${editingTx ? 'Save Changes' : 'Add Transaction'}</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  private renderOverviewTab(snapshot: ReturnType<typeof computeMonthlyBudgetSnapshot>): string {
    const currency = this.state.settings.currency;
    const activeMonth = this.state.settings.activeMonth;
    const isEmpty = this.state.transactions.length === 0;
    const accounts = this.getAccounts();
    const accountSummaries = computeAccountBalances(accounts, this.state.transactions);
    const cashFlowSeries = computeCashFlowSeries(this.state.transactions, activeMonth, 6);
    const spendingSlices = computeSpendingBreakdown(
      activeMonth,
      this.state.envelopes,
      this.state.transactions
    );
    const radar = computeSubscriptionRadar(
      this.state.recurringTemplates,
      activeMonth,
      this.state.forecast.annualReturnPct
    );
    const totalDebtCents = sumCents(this.state.debts.map((d) => d.balanceCents));
    const totalAssetsCents =
      this.state.forecast.liquidCashCents + this.state.forecast.investmentBalanceCents;
    const netWorthCents = totalAssetsCents - totalDebtCents;
    const runway = computeEmergencyRunway(
      this.state.forecast.liquidCashCents,
      snapshot.essentialSpendCents,
      this.state.forecast.targetRunwayMonths
    );
    const hasRunwayData = runway.monthlyEssentialExpensesCents > 0;
    const hasBudgetActivity =
      snapshot.incomeCents > 0 || snapshot.totalBudgetedCents > 0 || snapshot.totalExpenseCents > 0;

    const rtaClass =
      snapshot.readyToAssignCents < 0
        ? 'text-rose'
        : snapshot.readyToAssignCents === 0
          ? hasBudgetActivity
            ? 'text-emerald'
            : ''
          : 'text-cyan';

    const netCashFlowClass =
      snapshot.netCashFlowCents < 0
        ? 'text-rose'
        : snapshot.netCashFlowCents > 0
          ? 'text-emerald'
          : '';

    const runwayValueText = hasRunwayData ? `${runway.runwayMonths.toFixed(1)} mo` : '—';
    const runwayClass = !hasRunwayData
      ? 'text-muted'
      : runway.status === 'strong'
        ? 'text-emerald'
        : runway.status === 'building'
          ? 'text-amber'
          : 'text-rose';

    const overspentEnvelopes = snapshot.envelopeSummaries.filter((s) => s.status === 'overspent');
    const hasEnvelopeAllocations = snapshot.envelopeSummaries.some(
      (s) => s.budgetedCents > 0 || s.spentCents > 0 || s.rolloverCents !== 0
    );

    const onboardingHtml = isEmpty
      ? `
        <section class="onboarding-hero">
          <div class="onboarding-copy">
            <span class="onboarding-eyebrow">v2.0 &bull; 100% Private &bull; Runs Entirely in Your Browser</span>
            <h1>Welcome to LedgerMatrix</h1>
            <p>
              Starts completely clean at <strong>${esc(formatMoney(0, currency))}</strong> — zero cloud accounts, zero bank logins.
              Load the 6-month v2.0 sample budget to explore multi-account rollups, Subscription Radar, and the 30-year FIRE simulator, or press <kbd>Ctrl+K</kbd> anytime.
            </p>
          </div>
          <div class="onboarding-actions">
            <button type="button" class="btn btn-primary btn-lg" data-action="load-demo">Load Sample Budget</button>
            <button type="button" class="btn btn-lg" data-action="open-tx-modal-income">+ Add First Income</button>
            <button type="button" class="btn btn-lg" data-tab="data">Import Bank CSV</button>
          </div>
        </section>
      `
      : '';

    return `
      ${onboardingHtml}
      <section class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Ready to Assign</div>
          <div class="kpi-value tabular ${rtaClass}">${esc(formatMoney(snapshot.readyToAssignCents, currency))}</div>
          <div class="kpi-meta">${
            hasBudgetActivity
              ? `Income ${esc(formatMoney(snapshot.incomeCents, currency))} &minus; Assigned ${esc(formatMoney(snapshot.totalBudgetedCents, currency))}`
              : 'Add income or set envelope budgets'
          }</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Monthly Net Cash Flow</div>
          <div class="kpi-value tabular ${netCashFlowClass}">${esc(
            snapshot.netCashFlowCents === 0
              ? formatMoney(0, currency)
              : formatMoney(snapshot.netCashFlowCents, currency, { signed: true })
          )}</div>
          <div class="kpi-meta">${
            snapshot.incomeCents > 0 || snapshot.totalExpenseCents > 0
              ? `Savings rate: ${snapshot.savingsRatePct.toFixed(1)}% &bull; Spent ${esc(formatMoney(snapshot.totalExpenseCents, currency))}`
              : 'No transactions recorded this month'
          }</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Estimated Net Worth</div>
          <div class="kpi-value tabular ${netWorthCents > 0 ? 'text-emerald' : netWorthCents < 0 ? 'text-rose' : ''}">${esc(formatMoney(netWorthCents, currency))}</div>
          <div class="kpi-meta">${
            totalAssetsCents > 0 || totalDebtCents > 0
              ? `Assets ${esc(formatMoney(totalAssetsCents, currency))} &minus; Debt ${esc(formatMoney(totalDebtCents, currency))}`
              : 'Set cash, investments & debts to track'
          }</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Emergency Runway</div>
          <div class="kpi-value tabular ${runwayClass}">${esc(runwayValueText)}</div>
          <div class="kpi-meta">${
            hasRunwayData
              ? `Target: ${runway.targetRunwayMonths} mo &bull; Essentials ${esc(formatMoney(runway.monthlyEssentialExpensesCents, currency))}/mo`
              : `No data yet &bull; Target: ${runway.targetRunwayMonths} mo`
          }</div>
        </div>
      </section>

      <section class="account-strip" aria-label="Account Balances">
        ${accountSummaries
          .map(
            (s) => `
              <button type="button" class="account-chip-card" data-filter-account="${esc(s.account.id)}" title="Click to filter transactions for ${esc(s.account.name)}">
                <div class="account-chip-top">
                  <span class="account-chip-name"><i class="dot" style="background:${esc(s.account.color)}"></i>${esc(s.account.name)}</span>
                  <span class="account-chip-type">${esc(ACCOUNT_TYPE_LABELS[s.account.type])}</span>
                </div>
                <div class="account-chip-bal tabular ${s.balanceCents < 0 ? 'text-rose' : s.balanceCents > 0 ? 'text-emerald' : ''}">
                  ${esc(formatMoney(s.balanceCents, currency))}
                </div>
                <div class="account-chip-meta">${s.transactionCount} transaction${s.transactionCount === 1 ? '' : 's'}</div>
              </button>
            `
          )
          .join('')}
      </section>

      ${
        radar.dueUnpostedCount > 0
          ? `
            <section class="radar-alert-banner">
              <div class="radar-alert-copy">
                <span class="badge badge-warning">Bills Radar</span>
                <strong>${radar.dueUnpostedCount} recurring bill${radar.dueUnpostedCount === 1 ? '' : 's'} due in ${esc(formatMonthLabel(activeMonth, true))} (${esc(formatMoney(radar.dueUnpostedTotalCents, currency))})</strong>
                <span class="text-muted">Annual recurring burn: ${esc(formatMoney(radar.totalAnnualBurnCents, currency))}/yr</span>
              </div>
              <div class="radar-alert-actions">
                <button type="button" class="btn btn-primary btn-sm" data-action="post-recurring">Post Due Bills to Ledger</button>
                <button type="button" class="btn btn-sm" data-tab="recurring">Open Bills &amp; Radar</button>
              </div>
            </section>
          `
          : ''
      }

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">6-Month Cash Flow</h2>
              <p class="card-subtitle">Income vs Expenses &amp; Net Savings trajectory</p>
            </div>
          </div>
          ${renderCashFlowBarChart(cashFlowSeries, currency)}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Spending Breakdown</h2>
              <p class="card-subtitle">Click any slice or category to filter transactions</p>
            </div>
          </div>
          ${renderSpendingDonutChart(spendingSlices, currency, this.filters.category)}
        </div>
      </section>

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Envelope Health Snapshot</h2>
              <p class="card-subtitle">${
                !hasEnvelopeAllocations
                  ? 'No monthly envelope budgets assigned yet'
                  : overspentEnvelopes.length > 0
                    ? `${overspentEnvelopes.length} overspent alert(s)`
                    : 'All envelopes within target'
              }</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="budget">Manage Envelopes</button>
          </div>
          ${
            !hasEnvelopeAllocations
              ? `<div class="chart-empty">Set your monthly envelope targets in <strong>Budget Envelopes</strong> or load the sample budget.</div>`
              : `
                <div class="envelope-list">
                  ${snapshot.envelopeSummaries
                    .slice(0, 5)
                    .map(
                      (s) => `
                      <div class="snapshot-envelope-row">
                        <div class="snapshot-envelope-head">
                          <span class="snapshot-envelope-label"><i class="dot" style="background:${esc(s.envelope.color)}"></i>${esc(s.envelope.name)}</span>
                          <span class="tabular snapshot-envelope-nums">
                            <strong>${esc(formatMoney(s.spentCents, currency))}</strong>
                            <span class="text-muted">/ ${esc(formatMoney(s.budgetedCents + s.rolloverCents, currency))}</span>
                          </span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${s.status}" style="width:${Math.min(100, s.utilizationPct)}%"></div>
                        </div>
                      </div>
                    `
                    )
                    .join('')}
                </div>
              `
          }
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Recent Transactions</h2>
              <p class="card-subtitle">Latest activity in ${esc(formatMonthLabel(activeMonth, true))}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="transactions">View All</button>
          </div>
          ${this.renderMiniTransactionsTable(activeMonth)}
        </div>
      </section>
    `;
  }

  private renderMiniTransactionsTable(activeMonth: string): string {
    const currency = this.state.settings.currency;
    const envMap = new Map(this.state.envelopes.map((e) => [e.id, e]));
    const acctMap = new Map(this.getAccounts().map((a) => [a.id, a]));
    const recent = this.state.transactions
      .filter((t) => getMonthFromDate(t.date) === activeMonth)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);

    if (recent.length === 0) {
      return `<div class="chart-empty">No transactions in ${esc(formatMonthLabel(activeMonth, true))}.</div>`;
    }

    return `
      <div class="table-wrap">
        <table class="data-table">
          <tbody>
            ${recent
              .map((tx) => {
                const env = envMap.get(tx.categoryId);
                const acct = acctMap.get(tx.accountId || DEFAULT_ACCOUNT_ID);
                return `
                  <tr>
                    <td class="tabular text-muted" style="white-space:nowrap">${esc(tx.date)}</td>
                    <td>
                      <div style="font-weight:600">${esc(tx.description)}</div>
                      <small class="text-muted">${esc(tx.type === 'income' ? 'Income' : env?.name || tx.categoryId)} &bull; ${esc(acct?.name || 'Checking')}</small>
                    </td>
                    <td class="tabular" style="text-align:right;font-weight:700">
                      <span class="${tx.type === 'income' ? 'text-emerald' : ''}">
                        ${tx.type === 'income' ? '+' : '-'}${esc(formatMoney(tx.amountCents, currency))}
                      </span>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderBudgetTab(snapshot: ReturnType<typeof computeMonthlyBudgetSnapshot>): string {
    const currency = this.state.settings.currency;
    const unposted = countUnpostedRecurring(
      this.state.recurringTemplates,
      this.state.settings.activeMonth
    );
    const rtaTone =
      snapshot.readyToAssignCents < 0
        ? 'is-overspent'
        : snapshot.readyToAssignCents === 0
          ? 'is-balanced'
          : 'is-ready';

    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="budget-hero-header">
          <div>
            <h2 class="card-title">Zero-Based Monthly Allocation</h2>
            <p class="card-subtitle">Give every dollar of income a job until Ready to Assign reaches zero.</p>
          </div>
          <div class="budget-hero-actions">
            ${
              unposted > 0
                ? `<button type="button" class="btn btn-primary" data-action="post-recurring">Post ${unposted} Due Bill${unposted === 1 ? '' : 's'}</button>`
                : this.state.recurringTemplates.length > 0
                  ? `<span class="badge badge-healthy">All Recurring Posted</span>`
                  : `<button type="button" class="btn btn-sm" data-tab="recurring">Set Up Bills &amp; Radar</button>`
            }
          </div>
        </div>

        <div class="budget-summary-strip">
          <div class="budget-metric">
            <small>Monthly Income</small>
            <strong class="tabular">${esc(formatMoney(snapshot.incomeCents, currency))}</strong>
          </div>
          <div class="budget-metric">
            <small>Total Assigned</small>
            <strong class="tabular">${esc(formatMoney(snapshot.totalBudgetedCents, currency))}</strong>
          </div>
          <div class="budget-metric">
            <small>Total Spent</small>
            <strong class="tabular">${esc(formatMoney(snapshot.totalExpenseCents, currency))}</strong>
          </div>
          <div class="budget-metric budget-metric-rta ${rtaTone}">
            <small>Ready to Assign</small>
            <strong class="tabular">${esc(formatMoney(snapshot.readyToAssignCents, currency))}</strong>
          </div>
        </div>

        <div class="envelope-list">
          ${snapshot.envelopeSummaries
            .map((s) => {
              const pool = s.budgetedCents + s.rolloverCents;
              const statusLabel =
                pool === 0 && s.spentCents === 0
                  ? 'Unassigned'
                  : s.status === 'overspent'
                    ? 'Overspent'
                    : s.status === 'warning'
                      ? 'Near Limit'
                      : 'On Track';
              const badgeClass =
                pool === 0 && s.spentCents === 0 ? 'badge-neutral' : `badge-${s.status}`;
              return `
                <div class="envelope-card">
                  <div class="envelope-row-top">
                    <div class="envelope-name">
                      <i class="dot" style="background:${esc(s.envelope.color)}"></i>
                      <span>${esc(s.envelope.name)}</span>
                      <span class="badge ${badgeClass}">${statusLabel}</span>
                      ${s.envelope.essential ? '<span class="badge badge-neutral">Essential</span>' : ''}
                    </div>
                    <div class="envelope-controls">
                      <label class="inline-budget-label">
                        <span>Budget</span>
                        <input
                          type="text"
                          class="inline-budget-input tabular"
                          data-bind="envelope-budget"
                          data-id="${esc(s.envelope.id)}"
                          value="${esc(centsToInputValue(s.budgetedCents))}"
                          aria-label="Monthly budget for ${esc(s.envelope.name)}"
                        />
                      </label>
                      <button type="button" class="btn btn-sm ${s.envelope.rollover ? 'is-toggle-on' : ''}" data-action="toggle-rollover" data-id="${esc(s.envelope.id)}">
                        Rollover: ${s.envelope.rollover ? 'ON' : 'OFF'}
                      </button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-envelope" data-id="${esc(s.envelope.id)}">Remove</button>
                    </div>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${s.status}" style="width:${Math.min(100, s.utilizationPct)}%"></div>
                  </div>
                  <div class="envelope-meta tabular">
                    <span>Spent: <strong>${esc(formatMoney(s.spentCents, currency))}</strong></span>
                    <span>Rollover: <strong>${esc(formatMoney(s.rolloverCents, currency, { signed: true }))}</strong></span>
                    <span>Pool: <strong>${esc(formatMoney(pool, currency))}</strong></span>
                    <span class="${s.availableCents < 0 ? 'text-rose' : s.availableCents > 0 ? 'text-emerald' : 'text-muted'}">
                      Available: <strong>${esc(formatMoney(s.availableCents, currency))}</strong>
                    </span>
                    <span class="envelope-util">${s.utilizationPct.toFixed(0)}% used</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Add Category Envelope</h2>
            <p class="card-subtitle">Create a custom spending or savings category with optional rollover.</p>
          </div>
        </div>
        <form data-form="add-envelope" class="form-grid">
          <div class="field field-full">
            <label>Envelope Name</label>
            <input name="name" placeholder="e.g. Travel Fund, Pet Care, or Home Maintenance" required />
          </div>
          <div class="field">
            <label>Monthly Budget</label>
            <input name="budget" placeholder="350.00" required />
          </div>
          <div class="field">
            <label>Accent Color</label>
            <input name="color" type="color" value="#10b981" style="height:38px;padding:3px;" />
          </div>
          <div class="field" style="justify-content:center;">
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="rollover" checked /> Enable Rollover</label>
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="essential" /> Essential Living Cost</label>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Envelope</button>
          </div>
        </form>
      </div>
    `;
  }

  private renderTransactionsTab(): string {
    const currency = this.state.settings.currency;
    const activeMonth = this.state.settings.activeMonth;
    const accounts = this.getAccounts();
    const rules = this.getRules();
    const envMap = new Map(this.state.envelopes.map((e) => [e.id, e]));
    const acctMap = new Map(accounts.map((a) => [a.id, a]));

    const filtered = this.state.transactions
      .filter((tx) => {
        if (this.filters.monthScope === 'active' && getMonthFromDate(tx.date) !== activeMonth) {
          return false;
        }
        if (this.filters.type !== 'all' && tx.type !== this.filters.type) return false;
        if (this.filters.category && tx.categoryId !== this.filters.category) return false;
        if (this.filters.account) {
          const txAcct = tx.accountId || DEFAULT_ACCOUNT_ID;
          if (txAcct !== this.filters.account) return false;
        }
        if (
          this.filters.tag &&
          !tx.tags.some((t) => t.toLowerCase().includes(this.filters.tag.toLowerCase()))
        ) {
          return false;
        }
        if (this.filters.search) {
          const q = this.filters.search.toLowerCase();
          const catName = envMap.get(tx.categoryId)?.name.toLowerCase() || '';
          const acctName = acctMap.get(tx.accountId || DEFAULT_ACCOUNT_ID)?.name.toLowerCase() || '';
          const match =
            tx.description.toLowerCase().includes(q) ||
            catName.includes(q) ||
            acctName.includes(q) ||
            tx.tags.some((t) => t.toLowerCase().includes(q));
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Multi-Account Transaction Ledger</h2>
            <p class="card-subtitle">Showing ${filtered.length} matching transaction(s) across Checking, Savings, Credit Card &amp; Investment</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal">+ Quick Add <kbd>N</kbd></button>
            <button type="button" class="btn btn-sm" data-action="clear-filters">Reset Filters</button>
          </div>
        </div>

        <div class="filter-bar">
          <input placeholder="Search merchant, account, category... (/)" value="${esc(this.filters.search)}" data-bind="filter-search" />
          <select data-bind="filter-account" aria-label="Filter by account">
            <option value="">All Accounts</option>
            ${accounts
              .map(
                (a) =>
                  `<option value="${esc(a.id)}" ${this.filters.account === a.id ? 'selected' : ''}>${esc(a.name)}</option>`
              )
              .join('')}
          </select>
          <select data-bind="filter-category" aria-label="Filter by category">
            <option value="">All Categories</option>
            <option value="income" ${this.filters.category === 'income' ? 'selected' : ''}>Income</option>
            ${this.state.envelopes
              .map(
                (e) =>
                  `<option value="${esc(e.id)}" ${this.filters.category === e.id ? 'selected' : ''}>${esc(e.name)}</option>`
              )
              .join('')}
          </select>
          <select data-bind="filter-type" aria-label="Filter by type">
            <option value="all" ${this.filters.type === 'all' ? 'selected' : ''}>All Types</option>
            <option value="expense" ${this.filters.type === 'expense' ? 'selected' : ''}>Expenses Only</option>
            <option value="income" ${this.filters.type === 'income' ? 'selected' : ''}>Income Only</option>
          </select>
          <select data-bind="filter-scope" aria-label="Filter by month scope">
            <option value="active" ${this.filters.monthScope === 'active' ? 'selected' : ''}>Active Month (${esc(formatMonthLabel(activeMonth, true))})</option>
            <option value="all" ${this.filters.monthScope === 'all' ? 'selected' : ''}>All Months</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="chart-empty">No transactions match the active filters. Press <kbd>N</kbd> to add one.</div>`
            : `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Account</th>
                      <th>Category</th>
                      <th>Tags</th>
                      <th style="text-align:right">Amount</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map((tx) => {
                        const env = envMap.get(tx.categoryId);
                        const acct = acctMap.get(tx.accountId || DEFAULT_ACCOUNT_ID);
                        return `
                          <tr>
                            <td class="tabular text-muted" style="white-space:nowrap">${esc(tx.date)}</td>
                            <td style="font-weight:600">${esc(tx.description)}</td>
                            <td>
                              <span class="account-pill">
                                <i class="dot" style="background:${esc(acct?.color || '#38bdf8')}"></i>${esc(acct?.name || 'Checking')}
                              </span>
                            </td>
                            <td>
                              ${
                                tx.type === 'income'
                                  ? '<span class="badge badge-healthy">Income</span>'
                                  : `<span><i class="dot" style="background:${esc(env?.color || '#64748b')}"></i>${esc(env?.name || tx.categoryId)}</span>`
                              }
                            </td>
                            <td>${tx.tags.map((t) => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</td>
                            <td class="tabular" style="text-align:right;font-weight:700;white-space:nowrap">
                              <span class="${tx.type === 'income' ? 'text-emerald' : ''}">
                                ${tx.type === 'income' ? '+' : '-'}${esc(formatMoney(tx.amountCents, currency))}
                              </span>
                            </td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                <button type="button" class="btn btn-sm" data-action="edit-tx" data-id="${esc(tx.id)}">Edit</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-tx" data-id="${esc(tx.id)}">Delete</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Smart Auto-Categorization Keyword Rules</h2>
            <p class="card-subtitle">Automatically assign categories &amp; accounts when adding transactions or importing bank CSVs (use <code>/</code> for multiple aliases).</p>
          </div>
          <span class="badge badge-healthy">${rules.filter((r) => r.enabled).length} Active Rule(s)</span>
        </div>

        ${
          rules.length > 0
            ? `
              <div class="table-wrap" style="margin-bottom:16px;">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Keyword Match</th>
                      <th>Target Envelope</th>
                      <th>Default Account</th>
                      <th>Status</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rules
                      .map((r) => {
                        const env = envMap.get(r.categoryId);
                        const acct = r.accountId ? acctMap.get(r.accountId) : null;
                        return `
                          <tr>
                            <td><code class="keyword-pill">${esc(r.keyword)}</code></td>
                            <td><i class="dot" style="background:${esc(env?.color || '#64748b')}"></i>${esc(env?.name || r.categoryId)}</td>
                            <td class="text-muted">${esc(acct?.name || 'Any')}</td>
                            <td>
                              <span class="badge ${r.enabled ? 'badge-healthy' : 'badge-neutral'}">${r.enabled ? 'Active' : 'Paused'}</span>
                            </td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                <button type="button" class="btn btn-sm" data-action="toggle-rule" data-id="${esc(r.id)}">${r.enabled ? 'Pause' : 'Enable'}</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-rule" data-id="${esc(r.id)}">Remove</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
            : ''
        }

        <form data-form="add-rule" class="form-grid">
          <div class="field">
            <label>Keyword(s) — separate with /</label>
            <input name="keyword" placeholder="e.g. uber / lyft or woolworths / trader joes" required />
          </div>
          <div class="field">
            <label>Auto-Assign Envelope</label>
            <select name="categoryId">
              ${this.state.envelopes.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Default Account (Optional)</label>
            <select name="accountId">
              <option value="">Keep Selected Account</option>
              ${accounts.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Smart Rule</button>
          </div>
        </form>
      </div>
    `;
  }

  private renderRecurringTab(): string {
    const currency = this.state.settings.currency;
    const activeMonth = this.state.settings.activeMonth;
    const accounts = this.getAccounts();
    const envMap = new Map(this.state.envelopes.map((e) => [e.id, e]));
    const acctMap = new Map(accounts.map((a) => [a.id, a]));
    const radar = computeSubscriptionRadar(
      this.state.recurringTemplates,
      activeMonth,
      this.state.forecast.annualReturnPct
    );
    const activeMonthNum = Number.parseInt(activeMonth.split('-')[1] || '1', 10) || 1;

    return `
      <section class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Annual Recurring Burn</div>
          <div class="kpi-value tabular">${esc(formatMoney(radar.totalAnnualBurnCents, currency))}<span class="kpi-unit">/yr</span></div>
          <div class="kpi-meta">${esc(formatMoney(radar.monthlyEquivalentBurnCents, currency))}/mo avg across ${radar.activeBillCount} active bill(s)</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Subscriptions Radar</div>
          <div class="kpi-value tabular text-cyan">${esc(formatMoney(radar.subscriptionAnnualBurnCents, currency))}<span class="kpi-unit">/yr</span></div>
          <div class="kpi-meta">${radar.subscriptionCount} active subscription(s) &bull; ${esc(formatMoney(radar.subscriptionMonthlyBurnCents, currency))}/mo</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Due in ${esc(formatMonthLabel(activeMonth, true))}</div>
          <div class="kpi-value tabular ${radar.dueUnpostedCount > 0 ? 'text-amber' : 'text-emerald'}">${radar.dueUnpostedCount} Pending</div>
          <div class="kpi-meta">${
            radar.dueUnpostedCount > 0
              ? `${esc(formatMoney(radar.dueUnpostedTotalCents, currency))} unposted bill total`
              : 'All due bills posted to ledger'
          }</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Unused Sub Savings Estimator</div>
          <div class="kpi-value tabular ${radar.unusedAnnualSavingsCents > 0 ? 'text-emerald' : 'text-muted'}">${esc(formatMoney(radar.unusedAnnualSavingsCents, currency))}<span class="kpi-unit">/yr</span></div>
          <div class="kpi-meta">${
            radar.unusedCount > 0
              ? `${radar.unusedCount} flagged &bull; 10-yr invested: <strong>${esc(formatMoney(radar.unusedTenYearInvestedCents, currency))}</strong>`
              : 'Flag any unused subscription below to estimate savings'
          }</div>
        </div>
      </section>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Upcoming Due-Date Calendar Strip &mdash; ${esc(formatMonthLabel(activeMonth, true))}</h2>
            <p class="card-subtitle">Chronological bill &amp; subscription timeline with 1-click duplicate-protected ledger posting.</p>
          </div>
          <button type="button" class="btn btn-primary" data-action="post-recurring">
            Post Due Bills to Ledger (${radar.dueUnpostedCount} pending)
          </button>
        </div>

        ${
          radar.upcomingEvents.length === 0
            ? `<div class="chart-empty">No recurring bills or subscriptions scheduled in ${esc(formatMonthLabel(activeMonth, true))}. Add one below or load the sample budget.</div>`
            : `
              <div class="calendar-strip">
                ${radar.upcomingEvents
                  .map(
                    (ev) => `
                      <div class="cal-event-card ${ev.posted ? 'is-posted' : 'is-due'} ${ev.flaggedUnused ? 'is-unused' : ''}">
                        <div class="cal-event-top">
                          <span class="cal-day-pill tabular">Day ${ev.dayOfMonth}</span>
                          <span class="badge ${ev.posted ? 'badge-healthy' : 'badge-warning'}">${ev.posted ? 'Posted' : 'Due'}</span>
                        </div>
                        <div class="cal-event-name">${esc(ev.name)}</div>
                        <div class="cal-event-amount tabular ${ev.type === 'income' ? 'text-emerald' : ''}">
                          ${ev.type === 'income' ? '+' : '-'}${esc(formatMoney(ev.amountCents, currency))}
                        </div>
                        <div class="cal-event-meta">
                          <span class="cadence-pill">${esc(ev.cadence)}</span>
                          ${ev.flaggedUnused ? '<span class="badge badge-overspent">Unused?</span>' : ev.isSubscription ? '<span class="tag-chip">Sub</span>' : ''}
                        </div>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            `
        }
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Recurring Bills &amp; Subscription Ledger</h2>
            <p class="card-subtitle">Flag unused subscriptions to calculate annual savings and 10-year compounded opportunity cost.</p>
          </div>
        </div>

        ${
          this.state.recurringTemplates.length === 0
            ? `<div class="chart-empty">No recurring templates configured yet.</div>`
            : `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Bill / Subscription</th>
                      <th>Cadence &amp; Schedule</th>
                      <th>Category / Account</th>
                      <th style="text-align:right">Cycle Cost</th>
                      <th style="text-align:right">Annual Burn</th>
                      <th>Status</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${this.state.recurringTemplates
                      .map((r) => {
                        const cadence = normalizeCadence(r.cadence);
                        const days = getScheduledDaysInMonth(r, activeMonth);
                        const posted = r.postedMonths.includes(activeMonth);
                        const annualCents = computeAnnualizedCents(r);
                        const env = envMap.get(r.categoryId);
                        const acct = acctMap.get(r.accountId || DEFAULT_ACCOUNT_ID);
                        const scheduleLabel =
                          cadence === 'annual'
                            ? `${MONTH_OPTIONS[(r.annualMonth ?? 1) - 1] || 'Jan'} Day ${r.dayOfMonth}`
                            : cadence === 'biweekly'
                              ? `Biweekly (Day ${r.dayOfMonth}${r.dayOfMonth <= 14 ? ` & ${r.dayOfMonth + 14}` : ''})`
                              : `Monthly (Day ${r.dayOfMonth})`;
                        const statusHtml = !r.active
                          ? '<span class="badge badge-neutral">Paused</span>'
                          : days.length === 0
                            ? '<span class="badge badge-neutral">Not Due</span>'
                            : posted
                              ? '<span class="badge badge-healthy">Posted</span>'
                              : '<span class="badge badge-warning">Due</span>';
                        return `
                          <tr class="${r.flaggedUnused ? 'row-flagged-unused' : ''}">
                            <td>
                              <div style="font-weight:600">${esc(r.name)}</div>
                              ${r.isSubscription ? '<span class="tag-chip">Subscription</span>' : ''}
                              ${r.flaggedUnused ? '<span class="badge badge-overspent">Flagged Unused</span>' : ''}
                            </td>
                            <td>
                              <span class="cadence-pill">${esc(cadence)}</span>
                              <div class="text-muted" style="font-size:12px;margin-top:2px;">${esc(scheduleLabel)}</div>
                            </td>
                            <td>
                              <div>${esc(r.type === 'income' ? 'Income' : env?.name || r.categoryId)}</div>
                              <small class="text-muted">${esc(acct?.name || 'Checking')}</small>
                            </td>
                            <td class="tabular" style="text-align:right;font-weight:700">${esc(formatMoney(r.amountCents, currency))}</td>
                            <td class="tabular" style="text-align:right;font-weight:700">${esc(formatMoney(annualCents, currency))}/yr</td>
                            <td>${statusHtml}</td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                ${
                                  r.type === 'expense'
                                    ? `<button type="button" class="btn btn-sm ${r.flaggedUnused ? 'is-toggle-on' : ''}" data-action="toggle-recurring-unused" data-id="${esc(r.id)}" title="Flag as unused to include in savings estimator">${r.flaggedUnused ? 'Keep' : 'Unused?'}</button>`
                                    : ''
                                }
                                <button type="button" class="btn btn-sm" data-action="toggle-recurring-active" data-id="${esc(r.id)}">${r.active ? 'Pause' : 'Resume'}</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-recurring" data-id="${esc(r.id)}">Remove</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Log Recurring Bill or Subscription</h2>
            <p class="card-subtitle">Track monthly, biweekly, or annual bills (Netflix, Rent, Internet, Gym, Cloud).</p>
          </div>
        </div>
        <form data-form="add-recurring" class="form-grid">
          <div class="field">
            <label for="recurring-name-input">Bill / Subscription Name</label>
            <input id="recurring-name-input" name="name" placeholder="Netflix, Rent, Fiber Internet, Gym..." required />
          </div>
          <div class="field">
            <label>Amount (per cycle)</label>
            <input name="amount" placeholder="22.99" required />
          </div>
          <div class="field">
            <label>Cadence</label>
            <select name="cadence">
              <option value="monthly">Monthly (12x/yr)</option>
              <option value="biweekly">Biweekly (26x/yr)</option>
              <option value="annual">Annual (1x/yr)</option>
            </select>
          </div>
          <div class="field">
            <label>Type</label>
            <select name="type">
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
          <div class="field">
            <label>Category</label>
            <select name="categoryId">
              ${this.state.envelopes.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Account</label>
            <select name="accountId">
              ${accounts.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Day of Month (1-28)</label>
            <input name="day" type="number" min="1" max="28" value="1" required />
          </div>
          <div class="field">
            <label>Renewal Month (if Annual)</label>
            <select name="annualMonth">
              ${MONTH_OPTIONS.map(
                (m, idx) =>
                  `<option value="${idx + 1}" ${idx + 1 === activeMonthNum ? 'selected' : ''}>${m}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field" style="justify-content:center;">
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="isSubscription" checked /> Subscription Radar Item</label>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Recurring Bill</button>
          </div>
        </form>
      </div>
    `;
  }

  private renderDebtTab(): string {
    const currency = this.state.settings.currency;
    const extraDollars = Math.round(this.state.settings.extraDebtPaymentCents / 100);
    const comparison = compareDebtStrategies(
      this.state.debts,
      this.state.settings.extraDebtPaymentCents,
      this.state.settings.activeMonth
    );
    const hasDebts = this.state.debts.length > 0;
    const savedInterest = Math.max(0, comparison.interestSavedWithAvalancheCents);
    const savedMonths = Math.max(0, comparison.monthsSavedWithAvalanche);

    const highlightBanner = hasDebts && !comparison.avalanche.unpayable && !comparison.snowball.unpayable
      ? savedInterest > 0 || savedMonths > 0
        ? `
          <div class="avalanche-highlight">
            <div class="avalanche-highlight-badge">Recommended Strategy</div>
            <div class="avalanche-highlight-headline tabular">
              Avalanche saves <strong>${esc(formatMoney(savedInterest, currency))}</strong> in interest${
                savedMonths > 0
                  ? ` &amp; finishes <strong>${savedMonths} ${savedMonths === 1 ? 'month' : 'months'} faster</strong>`
                  : ' on the same payoff timeline'
              }
            </div>
            <p class="avalanche-highlight-sub">
              Attacking your highest-APR balance first shrinks monthly interest compounding while Snowball clears smaller low-APR balances first.
            </p>
          </div>
        `
        : `
          <div class="avalanche-highlight is-neutral">
            <div class="avalanche-highlight-badge">Strategy Comparison</div>
            <div class="avalanche-highlight-headline">
              Both strategies produce the same payoff timeline for your current accounts.
            </div>
            <p class="avalanche-highlight-sub">
              When your smallest debt also carries the highest APR, Snowball and Avalanche follow the exact same order.
            </p>
          </div>
        `
      : '';

    const payoffOrderHtml =
      hasDebts && comparison.avalanche.payoffOrder.length > 1
        ? `
          <div class="payoff-order-grid">
            <div class="payoff-order-box">
              <div class="payoff-order-title"><i class="dot" style="background:var(--accent-emerald)"></i>Avalanche Payoff Order</div>
              <ol class="payoff-order-list">
                ${comparison.avalanche.payoffOrder
                  .map(
                    (item) =>
                      `<li><span>${esc(item.name)}</span><strong class="tabular">Mo ${item.payoffMonthIndex} (${esc(formatMonthLabel(item.payoffDate, true))})</strong></li>`
                  )
                  .join('')}
              </ol>
            </div>
            <div class="payoff-order-box">
              <div class="payoff-order-title"><i class="dot" style="background:var(--accent-amber)"></i>Snowball Payoff Order</div>
              <ol class="payoff-order-list">
                ${comparison.snowball.payoffOrder
                  .map(
                    (item) =>
                      `<li><span>${esc(item.name)}</span><strong class="tabular">Mo ${item.payoffMonthIndex} (${esc(formatMonthLabel(item.payoffDate, true))})</strong></li>`
                  )
                  .join('')}
              </ol>
            </div>
          </div>
        `
        : '';

    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Debt Snowball vs Debt Avalanche Simulator</h2>
            <p class="card-subtitle">Slide extra monthly payment to compare exact payoff dates, total interest, and savings.</p>
          </div>
        </div>

        <div class="slider-row">
          <strong>Extra Monthly Debt Payment</strong>
          <strong class="tabular text-emerald">${esc(formatMoney(this.state.settings.extraDebtPaymentCents, currency))}/mo</strong>
        </div>
        <input type="range" min="0" max="2500" step="25" value="${extraDollars}" data-bind="extra-debt-slider" />

        ${highlightBanner}

        <div class="pill-summary">
          <div class="stat-pill">
            <small>Avalanche Payoff (Highest APR First)</small>
            <strong class="tabular text-emerald">${
              !hasDebts
                ? '—'
                : comparison.avalanche.unpayable
                  ? 'Unpayable'
                  : `${comparison.avalanche.monthsToPayoff} mo (${formatMonthLabel(comparison.avalanche.payoffDate, true)})`
            }</strong>
            <div class="kpi-meta tabular">Total interest: ${esc(formatMoney(comparison.avalanche.totalInterestCents, currency))}</div>
          </div>
          <div class="stat-pill">
            <small>Snowball Payoff (Smallest First)</small>
            <strong class="tabular text-amber">${
              !hasDebts
                ? '—'
                : comparison.snowball.unpayable
                  ? 'Unpayable'
                  : `${comparison.snowball.monthsToPayoff} mo (${formatMonthLabel(comparison.snowball.payoffDate, true)})`
            }</strong>
            <div class="kpi-meta tabular">Total interest: ${esc(formatMoney(comparison.snowball.totalInterestCents, currency))}</div>
          </div>
          <div class="stat-pill">
            <small>Total Debt Balance</small>
            <strong class="tabular">${esc(formatMoney(comparison.avalanche.initialDebtCents, currency))}</strong>
            <div class="kpi-meta tabular">${this.state.debts.length} active account${this.state.debts.length === 1 ? '' : 's'}</div>
          </div>
        </div>

        <div style="margin-top:18px;">
          ${renderDebtComparisonChart(comparison, currency)}
        </div>

        ${payoffOrderHtml}
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Your Debt Accounts</h2></div>
          ${
            this.state.debts.length === 0
              ? `<div class="chart-empty">No debts added yet. Add credit cards or loans to run simulations.</div>`
              : `
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>Account</th><th style="text-align:right">Balance</th><th style="text-align:right">APR</th><th style="text-align:right">Min/mo</th><th></th></tr>
                    </thead>
                    <tbody>
                      ${this.state.debts
                        .map(
                          (d) => `
                          <tr>
                            <td style="font-weight:600">${esc(d.name)}</td>
                            <td class="tabular" style="text-align:right">${esc(formatMoney(d.balanceCents, currency))}</td>
                            <td class="tabular" style="text-align:right">${d.apr.toFixed(2)}%</td>
                            <td class="tabular" style="text-align:right">${esc(formatMoney(d.minPaymentCents, currency))}</td>
                            <td style="text-align:right"><button type="button" class="btn btn-danger btn-sm" data-action="delete-debt" data-id="${esc(d.id)}">Remove</button></td>
                          </tr>
                        `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              `
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Add Debt Account</h2>
              <p class="card-subtitle">Balances recalculate Snowball and Avalanche curves immediately.</p>
            </div>
          </div>
          <form data-form="add-debt" class="form-grid">
            <div class="field field-full">
              <label>Account Name</label>
              <input name="name" placeholder="e.g. Visa Sapphire or Auto Loan" required />
            </div>
            <div class="field">
              <label>Current Balance</label>
              <input name="balance" placeholder="4500.00" required />
            </div>
            <div class="field">
              <label>APR (%)</label>
              <input name="apr" type="number" step="0.01" min="0" max="99" placeholder="19.99" required />
            </div>
            <div class="field">
              <label>Minimum Monthly Payment</label>
              <input name="minPayment" placeholder="125.00" required />
            </div>
            <div class="field" style="justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">Add Debt</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  private renderForecastTab(snapshot: ReturnType<typeof computeMonthlyBudgetSnapshot>): string {
    const currency = this.state.settings.currency;
    const baselineIncome = snapshot.incomeCents;
    // Exclude investments/emergency transfers from core living expenses when estimating FIRE spend
    const coreExpenses =
      snapshot.essentialSpendCents > 0
        ? Math.max(snapshot.essentialSpendCents, snapshot.totalExpenseCents)
        : snapshot.totalExpenseCents;

    const fire = computeFireProjection({
      startMonth: this.state.settings.activeMonth,
      monthlyIncomeCents: baselineIncome,
      monthlyExpensesCents: coreExpenses,
      assumptions: this.state.forecast,
      debts: this.state.debts,
      extraDebtPaymentCents: this.state.settings.extraDebtPaymentCents
    });

    const runway = computeEmergencyRunway(
      this.state.forecast.liquidCashCents,
      snapshot.essentialSpendCents,
      this.state.forecast.targetRunwayMonths
    );
    const hasRunwayData = runway.monthlyEssentialExpensesCents > 0;
    const swr = this.state.forecast.safeWithdrawalRatePct ?? 4.0;
    const inflation = this.state.forecast.inflationPct ?? 2.5;
    const horizonYears = this.state.forecast.horizonYears ?? 20;

    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">FIRE / Net-Worth Projection &amp; What-If Simulator</h2>
            <p class="card-subtitle">${
              baselineIncome > 0 || fire.startingNetWorthCents > 0
                ? `Compounding ${horizonYears}-year trajectory · Real return ${fire.realAnnualReturnPct.toFixed(2)}% (Nominal ${fire.nominalAnnualReturnPct.toFixed(1)}% vs ${inflation.toFixed(1)}% inflation) · Saving ${esc(formatMoney(fire.monthlySavingsCents, currency))}/mo`
                : 'Add income, cash, or investment balances below (or load the sample budget) to project your Financial Independence date.'
            }</p>
          </div>
          <div class="swr-preset-group" role="group" aria-label="Safe Withdrawal Rate Presets">
            <span class="text-muted" style="font-size:12px;font-weight:600;">SWR:</span>
            <button type="button" class="btn btn-sm ${Math.abs(swr - 3.5) < 0.05 ? 'is-toggle-on' : ''}" data-action="set-swr" data-value="3.5">3.5% Conservative</button>
            <button type="button" class="btn btn-sm ${Math.abs(swr - 4.0) < 0.05 ? 'is-toggle-on' : ''}" data-action="set-swr" data-value="4.0">4.0% Classic</button>
          </div>
        </div>

        <div class="pill-summary" style="margin-top:0;margin-bottom:18px;">
          <div class="stat-pill">
            <small>Projected FI Date (${swr.toFixed(1)}% SWR)</small>
            <strong class="tabular ${fire.fiDate ? 'text-emerald' : 'text-muted'}">${
              fire.fiDate
                ? `${esc(formatMonthLabel(fire.fiDate, true))} (${fire.yearsToFi?.toFixed(1)} yr)`
                : '—'
            }</strong>
            <div class="kpi-meta">${
              fire.fiTargetCents > 0
                ? `Target: ${esc(formatMoney(fire.fiTargetCents, currency))} (${(100 / swr).toFixed(1)}x spend)`
                : 'Add income/expenses to compute FI target'
            }</div>
          </div>
          <div class="stat-pill">
            <small>Coast-FIRE Status (${horizonYears}-Yr Horizon)</small>
            <strong class="tabular ${fire.isCoastFireToday ? 'text-emerald' : fire.coastFireDate ? 'text-cyan' : 'text-muted'}">${
              fire.fiTargetCents === 0
                ? '—'
                : fire.isCoastFireToday
                  ? 'Coast-FIRE Reached!'
                  : fire.coastFireDate
                    ? `Coast by ${esc(formatMonthLabel(fire.coastFireDate, true))}`
                    : `Need ${esc(formatMoney(fire.coastFireTargetTodayCents, currency))}`
            }</strong>
            <div class="kpi-meta">Coast number today: ${esc(formatMoney(fire.coastFireTargetTodayCents, currency))}</div>
          </div>
          <div class="stat-pill">
            <small>Year-${horizonYears} Net Worth (Real)</small>
            <strong class="tabular ${fire.endingRealNetWorthCents > 0 ? 'text-emerald' : ''}">${esc(formatMoney(fire.endingRealNetWorthCents, currency))}</strong>
            <div class="kpi-meta tabular">Nominal: ${esc(formatMoney(fire.endingNominalNetWorthCents, currency))}</div>
          </div>
          <div class="stat-pill">
            <small>Emergency Runway</small>
            <strong class="tabular ${hasRunwayData ? '' : 'text-muted'}">${hasRunwayData ? `${runway.runwayMonths.toFixed(1)} / ${runway.targetRunwayMonths} mo` : '—'}</strong>
            <div class="kpi-meta">${!hasRunwayData ? 'No data yet' : runway.gapCents === 0 ? 'Fully funded!' : `Gap: ${esc(formatMoney(runway.gapCents, currency))}`}</div>
          </div>
        </div>

        <div class="fire-sliders-grid">
          <div>
            <div class="slider-row"><span>Projection Horizon</span><strong class="tabular text-cyan">${horizonYears} Years</strong></div>
            <input type="range" min="1" max="30" step="1" value="${horizonYears}" data-bind="forecast-horizon-years" />
          </div>
          <div>
            <div class="slider-row"><span>Monthly Savings Rate</span><strong class="tabular text-emerald">${this.state.forecast.savingsRatePct}% (${esc(formatMoney(fire.monthlySavingsCents, currency))}/mo)</strong></div>
            <input type="range" min="0" max="80" step="1" value="${this.state.forecast.savingsRatePct}" data-bind="forecast-savings-rate" />
          </div>
          <div>
            <div class="slider-row"><span>Expected Annual Return</span><strong class="tabular text-cyan">${this.state.forecast.annualReturnPct.toFixed(1)}%</strong></div>
            <input type="range" min="0" max="15" step="0.5" value="${this.state.forecast.annualReturnPct}" data-bind="forecast-return-rate" />
          </div>
          <div>
            <div class="slider-row"><span>Inflation Rate</span><strong class="tabular text-amber">${inflation.toFixed(1)}%</strong></div>
            <input type="range" min="0" max="8" step="0.25" value="${inflation}" data-bind="forecast-inflation" />
          </div>
          <div>
            <div class="slider-row"><span>Safe Withdrawal Rate (SWR)</span><strong class="tabular">${swr.toFixed(2)}%</strong></div>
            <input type="range" min="3" max="5" step="0.25" value="${swr}" data-bind="forecast-swr" />
          </div>
          <div>
            <div class="slider-row"><span>Invest vs Cash Split</span><strong class="tabular">${this.state.forecast.investmentAllocationPct}% Invested</strong></div>
            <input type="range" min="0" max="100" step="5" value="${this.state.forecast.investmentAllocationPct}" data-bind="forecast-invest-alloc" />
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:18px;">
          <div class="field">
            <label>Current Liquid Cash</label>
            <input value="${esc(centsToInputValue(this.state.forecast.liquidCashCents))}" data-bind="forecast-cash" />
          </div>
          <div class="field">
            <label>Current Investment Portfolio</label>
            <input value="${esc(centsToInputValue(this.state.forecast.investmentBalanceCents))}" data-bind="forecast-invest" />
          </div>
          <div class="field">
            <label>Target Emergency Runway (Months)</label>
            <input type="number" min="1" max="24" value="${this.state.forecast.targetRunwayMonths}" data-bind="forecast-runway-target" />
          </div>
        </div>

        ${renderFireProjectionChart(fire, currency)}

        <div class="milestone-rail">
          ${fire.milestones
            .map(
              (ms) => `
                <div class="milestone-card ${ms.reached ? 'is-reached' : ''}">
                  <div class="milestone-top">
                    <span class="milestone-label">${esc(ms.label)}</span>
                    <span class="badge ${ms.reached ? 'badge-healthy' : 'badge-neutral'}">${ms.reached ? 'On Track' : `> ${horizonYears} yr`}</span>
                  </div>
                  <div class="milestone-target tabular">${esc(formatMoney(ms.targetCents, currency))}</div>
                  <div class="milestone-eta">${
                    ms.reached && ms.date
                      ? `${esc(formatMonthLabel(ms.date, true))} (Yr ${ms.yearOffset?.toFixed(1)})`
                      : 'Outside current horizon'
                  }</div>
                </div>
              `
            )
            .join('')}
        </div>
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Savings Goals Tracker</h2></div>
          <div class="envelope-list">
            ${
              this.state.goals.length === 0
                ? `<div class="chart-empty">Create savings goals to track milestones and ETA.</div>`
                : this.state.goals
                    .map((g) => {
                      const gp = computeGoalProgress(g);
                      return `
                        <div class="envelope-card">
                          <div class="envelope-row-top">
                            <div class="envelope-name">
                              <i class="dot" style="background:${esc(g.color)}"></i>
                              <span>${esc(g.name)}</span>
                            </div>
                            <button type="button" class="btn btn-danger btn-sm" data-action="delete-goal" data-id="${esc(g.id)}">Remove</button>
                          </div>
                          <div class="progress-track">
                            <div class="progress-fill healthy" style="width:${gp.progressPct}%;background:${esc(g.color)}"></div>
                          </div>
                          <div class="envelope-meta tabular">
                            <span><strong>${esc(formatMoney(g.currentCents, currency))}</strong> / ${esc(formatMoney(g.targetCents, currency))} (${gp.progressPct.toFixed(1)}%)</span>
                            <span>+${esc(formatMoney(g.monthlyContributionCents, currency))}/mo</span>
                            <span>${gp.monthsToTarget === 0 ? 'Completed!' : gp.monthsToTarget === null ? 'Set monthly contribution' : `ETA: ${gp.monthsToTarget} mo`}</span>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Add Savings Goal</h2></div>
          <form data-form="add-goal" class="form-grid">
            <div class="field field-full"><label>Goal Name</label><input name="name" placeholder="e.g. 6-Month Emergency Reserve or Japan Trip" required /></div>
            <div class="field"><label>Target Amount</label><input name="target" placeholder="15000.00" required /></div>
            <div class="field"><label>Saved So Far</label><input name="current" placeholder="3500.00" value="0.00" /></div>
            <div class="field"><label>Monthly Contribution</label><input name="monthly" placeholder="450.00" value="250.00" /></div>
            <div class="field"><label>Color</label><input name="color" type="color" value="#22d3ee" style="height:38px;padding:3px;" /></div>
            <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Add Goal</button></div>
          </form>
        </div>
      </div>
    `;
  }

  private renderDataTab(): string {
    const csvHeaders = this.csvWizard?.rows[0] || [];
    const previewRows = this.csvWizard ? this.csvWizard.rows.slice(1, 5) : [];
    const activeRuleCount = this.getRules().filter((r) => r.enabled).length;
    const colOptions = (selected: number, allowNone = false) => `
      ${allowNone ? `<option value="-1" ${selected === -1 ? 'selected' : ''}>— None —</option>` : ''}
      ${csvHeaders.map((h, i) => `<option value="${i}" ${selected === i ? 'selected' : ''}>Col ${i + 1}: ${esc(h)}</option>`).join('')}
    `;

    return `
      <div class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Smart Bank CSV Import</h2>
              <p class="card-subtitle">RFC-4180 parser with auto column detection + ${activeRuleCount} smart keyword auto-categorization rule(s).</p>
            </div>
          </div>
          <div class="field" style="margin-bottom:14px;">
            <label>Select Bank CSV File</label>
            <input type="file" accept=".csv,text/csv" data-file="csv" />
          </div>

          ${
            this.csvWizard
              ? `
                <div class="envelope-card">
                  <div style="font-weight:700;margin-bottom:10px;">Mapping: ${esc(this.csvWizard.fileName)} (${Math.max(0, this.csvWizard.rows.length - 1)} data rows)</div>
                  <div class="form-grid" style="margin-bottom:12px;">
                    <div class="field"><label>Date Column</label><select data-bind="csv-map-date">${colOptions(this.csvWizard.mapping.dateCol)}</select></div>
                    <div class="field"><label>Description Column</label><select data-bind="csv-map-desc">${colOptions(this.csvWizard.mapping.descriptionCol)}</select></div>
                    <div class="field"><label>Amount Column (Signed)</label><select data-bind="csv-map-amount">${colOptions(this.csvWizard.mapping.amountCol, true)}</select></div>
                    <div class="field"><label>Debit Column (Optional)</label><select data-bind="csv-map-debit">${colOptions(this.csvWizard.mapping.debitCol, true)}</select></div>
                    <div class="field"><label>Credit Column (Optional)</label><select data-bind="csv-map-credit">${colOptions(this.csvWizard.mapping.creditCol, true)}</select></div>
                    <div class="field"><label>Category Column (Optional)</label><select data-bind="csv-map-category">${colOptions(this.csvWizard.mapping.categoryCol, true)}</select></div>
                  </div>
                  ${
                    previewRows.length > 0
                      ? `
                        <div class="table-wrap" style="margin-bottom:12px;">
                          <table class="data-table">
                            <thead><tr>${csvHeaders.slice(0, 6).map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
                            <tbody>
                              ${previewRows.map((r) => `<tr>${r.slice(0, 6).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
                            </tbody>
                          </table>
                        </div>
                      `
                      : ''
                  }
                  <div style="display:flex;gap:10px;">
                    <button type="button" class="btn btn-primary" data-action="confirm-csv-import">Import Transactions</button>
                    <button type="button" class="btn" data-action="cancel-csv-import">Cancel</button>
                  </div>
                </div>
              `
              : ''
          }

          <div style="margin-top:16px;">
            <button type="button" class="btn" data-action="export-csv">Export All Transactions as CSV</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Encrypted &amp; Plain JSON Workspace Backup</h2>
              <p class="card-subtitle">Portable v2.0 backups encrypted locally with Web Crypto AES-256-GCM + PBKDF2.</p>
            </div>
          </div>

          <div class="field" style="margin-bottom:12px;">
            <label>Encryption Passphrase (for encrypted export)</label>
            <input id="backup-passphrase" type="password" placeholder="Optional strong passphrase..." />
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
            <button type="button" class="btn btn-primary" data-action="export-encrypted">Export Encrypted Backup</button>
            <button type="button" class="btn" data-action="export-json">Export Plain JSON</button>
          </div>

          <div class="field" style="margin-bottom:10px;">
            <label>Restore Passphrase (only needed for encrypted backups)</label>
            <input id="restore-passphrase" type="password" placeholder="Enter passphrase before choosing encrypted file" />
          </div>
          <div class="field" style="margin-bottom:20px;">
            <label>Restore Workspace JSON</label>
            <input type="file" accept=".json,application/json" data-file="backup" />
          </div>

          <div style="border-top:1px solid var(--border-subtle);padding-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn" data-action="load-demo">Load Sample Budget</button>
            <button type="button" class="btn btn-danger" data-action="reset-blank">Reset to Blank Workspace</button>
          </div>
        </div>
      </div>
    `;
  }
}
