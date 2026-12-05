import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { ReportActions } from "@/components/reports/report-actions";
import { formatRupiah } from "@/lib/format";

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ awal?: string; akhir?: string }> }) {
  const { awal, akhir } = await searchParams;
  const supabase = await createClient();
  if (!supabase) return null;
  const today = new Date().toISOString().slice(0, 10);
  const start = awal || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const end = akhir || today;

  const [{ data: school }, { data }] = await Promise.all([
    supabase.from("school_profile").select("*").eq("id", 1).maybeSingle(),
    supabase.from("transactions").select("transaction_number, transaction_date, type, source_or_recipient, description, amount, status")
      .eq("status", "aktif").gte("transaction_date", start).lte("transaction_date", end).order("transaction_date"),
  ]);

  const { data: priorRows } = await supabase
    .from("transactions")
    .select("type, amount")
    .eq("status", "aktif")
    .lt("transaction_date", start);

  const rows = data || [];
  const income = rows.filter((row) => row.type === "pemasukan").reduce((sum, row) => sum + Number(row.amount), 0);
  const expense = rows.filter((row) => row.type === "pengeluaran").reduce((sum, row) => sum + Number(row.amount), 0);
  const configuredInitialBalance = Number(school?.initial_balance || 0);
  const priorIncome = (priorRows || []).filter((row) => row.type === "pemasukan").reduce((sum, row) => sum + Number(row.amount), 0);
  const priorExpense = (priorRows || []).filter((row) => row.type === "pengeluaran").reduce((sum, row) => sum + Number(row.amount), 0);
  const initialBalance = configuredInitialBalance + priorIncome - priorExpense;
  const period = `${new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(`${start}T00:00:00`))} - ${new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(`${end}T00:00:00`))}`;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Laporan Keuangan</h1><p className="mt-1 text-sm text-gray-500">Laporan gabungan berdasarkan rentang tanggal</p></div>
        <ReportActions schoolName={school?.school_name || "MI Islamiyah 2 Penganten"} rows={rows} period={period} initialBalance={initialBalance} income={income} expense={expense} />
      </div>
      <form className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div><label className="mb-1 block text-sm font-semibold">Tanggal Awal</label><input name="awal" type="date" defaultValue={start} className="h-10 rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1 block text-sm font-semibold">Tanggal Akhir</label><input name="akhir" type="date" defaultValue={end} className="h-10 rounded-lg border border-gray-300 px-3" /></div>
        <button className="h-10 rounded-lg bg-[#176B45] px-5 text-sm font-semibold text-white">Tampilkan</button>
      </form>
      <section className="print-area rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-center gap-4 border-b pb-5">
          <Image src="/logo-sekolah.png" alt="Logo MI Islamiyah 2 Penganten" width={80} height={80} className="h-16 w-16 shrink-0 object-contain print:h-20 print:w-20" />
          <div className="text-center">
            <h2 className="text-xl font-bold">{school?.school_name || "MI Islamiyah 2 Penganten"}</h2>
            <p className="mt-1 font-semibold">Laporan Keuangan Gabungan</p>
            <p className="mt-1 text-sm text-gray-500">{period}</p>
          </div>
        </div>
        <div className="grid gap-3 py-5 sm:grid-cols-4">
          <div><p className="text-xs text-gray-500">Saldo Awal</p><p className="mt-1 font-bold">{formatRupiah(initialBalance)}</p></div>
          <div><p className="text-xs text-gray-500">Total Pemasukan</p><p className="mt-1 font-bold text-green-700">{formatRupiah(income)}</p></div>
          <div><p className="text-xs text-gray-500">Total Pengeluaran</p><p className="mt-1 font-bold text-red-700">{formatRupiah(expense)}</p></div>
          <div><p className="text-xs text-gray-500">Saldo Akhir</p><p className="mt-1 font-bold text-[#176B45]">{formatRupiah(initialBalance + income - expense)}</p></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm"><thead className="border-y bg-gray-50"><tr><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Nomor</th><th className="px-3 py-3">Jenis</th><th className="px-3 py-3">Sumber/Tujuan</th><th className="px-3 py-3 text-right">Jumlah</th></tr></thead>
          <tbody>{rows.length ? rows.map((row) => <tr key={row.transaction_number} className="border-b"><td className="px-3 py-3">{row.transaction_date}</td><td className="px-3 py-3">{row.transaction_number}</td><td className="px-3 py-3">{row.type === "pemasukan" ? "Pemasukan" : "Pengeluaran"}</td><td className="px-3 py-3">{row.source_or_recipient}</td><td className={`px-3 py-3 text-right font-semibold ${row.type === "pemasukan" ? "text-green-700" : "text-red-700"}`}>{formatRupiah(Number(row.amount))}</td></tr>) : <tr><td colSpan={5} className="p-10 text-center text-gray-500">Tidak ada transaksi pada periode ini.</td></tr>}</tbody></table>
        </div>
      </section>
    </div>
  );
}
