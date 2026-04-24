/**
 * Wallet and payout types.
 *
 * IMPORTANT: All monetary values are integer cents (USD).
 */

export type TransactionType = "EARNING" | "WITHDRAWAL" | "REFUND_DEBIT";

export type PayoutMethodType = "MOBILE_MONEY" | "BANK_TRANSFER";

export type WithdrawalStatus = "PROCESSING" | "COMPLETED" | "FAILED";

export interface WalletSummary {
  /** Ready-to-withdraw balance in USD cents */
  availableBalance: number;
  /** Tied to in-progress orders — not yet withdrawable */
  pendingBalance: number;
  /** All-time total earned in USD cents */
  totalEarned: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  /** Positive = credit, negative = debit (USD cents) */
  amount: number;
  runningBalance: number;
  orderId?: string;
  createdAt: string;
}

export interface MobileMoneyMethod {
  type: "MOBILE_MONEY";
  id: string;
  label: string;
  provider: string; // e.g. "MTN Liberia"
  phoneNumber: string;
  isDefault: boolean;
}

export interface BankTransferMethod {
  type: "BANK_TRANSFER";
  id: string;
  label: string;
  bankName: string;
  accountNumber: string; // masked: "****7890"
  accountHolderName: string;
  isDefault: boolean;
}

export type PayoutMethod = MobileMoneyMethod | BankTransferMethod;

export interface WithdrawalRecord {
  id: string;
  amount: number;
  fee: number;
  netAmount: number;
  payoutMethod: PayoutMethod;
  status: WithdrawalStatus;
  reference: string;
  createdAt: string;
  completedAt?: string;
}
