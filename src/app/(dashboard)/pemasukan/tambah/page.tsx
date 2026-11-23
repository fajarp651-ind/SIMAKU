import { TransactionForm } from "@/components/transactions/transaction-form";

export default function AddIncomePage() {
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Tambah Pemasukan</h1><p className="mt-1 text-sm text-gray-500">Catat penerimaan dana sekolah</p></div>
      <TransactionForm type="pemasukan" />
    </div>
  );
}
