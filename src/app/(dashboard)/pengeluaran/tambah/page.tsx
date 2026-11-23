import { TransactionForm } from "@/components/transactions/transaction-form";

export default function AddExpensePage() {
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Tambah Pengeluaran</h1><p className="mt-1 text-sm text-gray-500">Catat pembayaran operasional sekolah</p></div>
      <TransactionForm type="pengeluaran" />
    </div>
  );
}
