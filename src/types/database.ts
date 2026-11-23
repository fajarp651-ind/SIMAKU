export type TransactionType = "pemasukan" | "pengeluaran";
export type TransactionStatus = "aktif" | "dibatalkan";

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  transaction_number: string;
  category_id: string;
  type: TransactionType;
  transaction_date: string;
  amount: number;
  source_or_recipient: string;
  description: string;
  receipt_path: string | null;
  status: TransactionStatus;
  categories?: Category | null;
}

