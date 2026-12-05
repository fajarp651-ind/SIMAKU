import Link from "next/link";
import { Plus, TrendingDown } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/format";
import { TransactionActions } from "@/components/transactions/transaction-actions";

export default async function ExpensePage() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("transactions")
    .select("id, transaction_number, transaction_date, amount, source_or_recipient, description, status, categories(name)")
    .eq("type", "pengeluaran")
    .order("transaction_date", { ascending: false });

  const rows = data || [];
  const activeRows = rows.filter((row) => row.status === "aktif");
  const activeTotal = activeRows.reduce((sum, row) => sum + Number(row.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Pengeluaran</h1><p className="mt-1 text-sm text-gray-500">Kelola dan koreksi catatan pengeluaran sekolah</p></div>
        <Link href="/pengeluaran/tambah" className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"><Plus size={18} /> Tambah Pengeluaran</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="flex items-center gap-4 rounded-xl border border-red-100 bg-white p-5 shadow-sm">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-red-700"><TrendingDown size={23} /></div>
          <div><p className="text-sm text-gray-500">Total pengeluaran aktif</p><p className="mt-1 text-xl font-bold text-red-700">{formatRupiah(activeTotal)}</p></div>
        </section>
        <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Jumlah catatan</p><p className="mt-1 text-xl font-bold">{rows.length}</p>
          <p className="mt-1 text-xs text-gray-500">{rows.length - activeRows.length} transaksi dibatalkan tersimpan di riwayat</p>
        </section>
      </div>
      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">Belum ada data pengeluaran.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-5 py-3">Nomor</th><th className="px-5 py-3">Tanggal</th><th className="px-5 py-3">Kategori</th><th className="px-5 py-3">Tujuan</th><th className="px-5 py-3 text-right">Jumlah</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Aksi</th></tr></thead>
              <tbody>{rows.map((row) => (
                <tr key={row.id} className="border-t transition hover:bg-gray-50/80">
                  <td className="px-5 py-3 font-medium"><Link className="hover:text-[#176B45]" href={`/transaksi/${row.id}`}>{row.transaction_number}</Link></td>
                  <td className="px-5 py-3">{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(`${row.transaction_date}T00:00:00`))}</td>
                  <td className="px-5 py-3">{(row.categories as unknown as { name?: string } | null)?.name || "-"}</td>
                  <td className="px-5 py-3">{row.source_or_recipient}</td>
                  <td className="px-5 py-3 text-right font-bold text-red-700">{formatRupiah(Number(row.amount))}</td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.status === "aktif" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>{row.status}</span></td>
                  <td className="px-5 py-3"><TransactionActions id={row.id} status={row.status} type="pengeluaran" receiptPath={null} compact /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
