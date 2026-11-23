import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/components/dashboard/finance-chart";

export default async function TransactionsPage() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("transactions")
    .select("id, transaction_number, transaction_date, type, amount, source_or_recipient, description, status, categories(name)")
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-bold">Riwayat Transaksi</h1><p className="mt-1 text-sm text-gray-500">Seluruh pemasukan dan pengeluaran sekolah</p></div>
      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {(!data || data.length === 0) ? <div className="p-12 text-center text-sm text-gray-500">Belum ada riwayat transaksi.</div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-3">Nomor</th><th className="px-5 py-3">Tanggal</th><th className="px-5 py-3">Jenis</th><th className="px-5 py-3">Kategori</th><th className="px-5 py-3">Sumber/Tujuan</th><th className="px-5 py-3 text-right">Pemasukan</th><th className="px-5 py-3 text-right">Pengeluaran</th><th className="px-5 py-3">Status</th></tr></thead>
              <tbody>{data.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-5 py-3 font-medium"><Link href={`/transaksi/${row.id}`} className="hover:text-[#176B45]">{row.transaction_number}</Link></td>
                  <td className="px-5 py-3">{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(`${row.transaction_date}T00:00:00`))}</td>
                  <td className="px-5 py-3">{row.type === "pemasukan" ? "Pemasukan" : "Pengeluaran"}</td>
                  <td className="px-5 py-3">{(row.categories as unknown as { name?: string } | null)?.name || "-"}</td>
                  <td className="px-5 py-3">{row.source_or_recipient}</td>
                  <td className="px-5 py-3 text-right font-bold text-green-700">{row.type === "pemasukan" ? formatRupiah(Number(row.amount)) : "-"}</td>
                  <td className="px-5 py-3 text-right font-bold text-red-700">{row.type === "pengeluaran" ? formatRupiah(Number(row.amount)) : "-"}</td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2 py-1 text-xs ${row.status === "aktif" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>{row.status}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
