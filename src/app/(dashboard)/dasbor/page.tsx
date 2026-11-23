import Link from "next/link";
import { Plus, ReceiptText, TrendingDown, TrendingUp, WalletCards } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { FinanceChart, formatRupiah } from "@/components/dashboard/finance-chart";

export default async function DashboardPage() {
  const supabase = await createClient();
  if (!supabase) return null;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);

  const [{ data: transactions }, { data: school }, { data: balanceData }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, transaction_number, type, transaction_date, amount, source_or_recipient, description, status, categories(name)")
      .eq("status", "aktif")
      .gte("transaction_date", startOfMonth)
      .lte("transaction_date", today)
      .order("transaction_date", { ascending: false })
      .limit(100),
    supabase.from("school_profile").select("initial_balance").eq("id", 1).maybeSingle(),
    supabase.rpc("current_balance").maybeSingle(),
  ]);

  const rows = transactions || [];
  const pemasukan = rows.filter((row) => row.type === "pemasukan").reduce((sum, row) => sum + Number(row.amount), 0);
  const pengeluaran = rows.filter((row) => row.type === "pengeluaran").reduce((sum, row) => sum + Number(row.amount), 0);
  const saldo = Number(balanceData ?? school?.initial_balance ?? 0);

  const chartData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      bulan: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(date),
      pemasukan: 0,
      pengeluaran: 0,
    };
  });

  const { data: chartTransactions } = await supabase
    .from("transactions")
    .select("type, amount, transaction_date")
    .eq("status", "aktif")
    .gte("transaction_date", new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString().slice(0, 10));

  chartTransactions?.forEach((row) => {
    const date = new Date(`${row.transaction_date}T00:00:00`);
    const monthName = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(date);
    const item = chartData.find((value) => value.bulan === monthName);
    if (!item) return;
    if (row.type === "pemasukan") item.pemasukan += Number(row.amount);
    else item.pengeluaran += Number(row.amount);
  });

  const cards = [
    { label: "Saldo Saat Ini", value: saldo, icon: WalletCards, color: "bg-[#176B45]", text: "text-[#176B45]" },
    { label: "Pemasukan Bulan Ini", value: pemasukan, icon: TrendingUp, color: "bg-green-100", text: "text-green-700" },
    { label: "Pengeluaran Bulan Ini", value: pengeluaran, icon: TrendingDown, color: "bg-red-100", text: "text-red-700" },
    { label: "Jumlah Transaksi", value: rows.length, icon: ReceiptText, color: "bg-blue-100", text: "text-blue-700", isCount: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dasbor Keuangan</h1>
          <p className="mt-1 text-sm text-gray-500">Ringkasan keuangan MI Islamiyah 2 Penganten</p>
        </div>
        <div className="flex gap-2">
          <Link href="/pemasukan/tambah" className="flex h-10 items-center gap-2 rounded-lg bg-[#34A853] px-4 text-sm font-semibold text-white">
            <Plus size={18} /> Tambah Pemasukan
          </Link>
          <Link href="/pengeluaran/tambah" className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white">
            <Plus size={18} /> Tambah Pengeluaran
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className={`grid h-11 w-11 place-items-center rounded-lg ${card.color} ${card.text}`}>
                  <Icon size={22} />
                </div>
              </div>
              <p className="mt-4 text-sm text-gray-500">{card.label}</p>
              <p className={`mt-1 text-xl font-bold ${card.text}`}>
                {card.isCount ? card.value : formatRupiah(Number(card.value))}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold">Pemasukan dan Pengeluaran</h2>
          {chartTransactions && chartTransactions.length > 0 ? (
            <FinanceChart data={chartData} />
          ) : (
            <div className="grid h-[280px] place-items-center rounded-lg border border-dashed text-sm text-gray-500">
              Belum ada transaksi untuk ditampilkan.
            </div>
          )}
        </section>
        <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="font-bold">Ringkasan Keuangan</h2>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Saldo awal</span><strong>{formatRupiah(Number(school?.initial_balance || 0))}</strong></div>
            <div className="flex justify-between"><span className="text-gray-500">Pemasukan bulan ini</span><strong className="text-green-700">{formatRupiah(pemasukan)}</strong></div>
            <div className="flex justify-between"><span className="text-gray-500">Pengeluaran bulan ini</span><strong className="text-red-700">{formatRupiah(pengeluaran)}</strong></div>
            <hr />
            <div className="flex justify-between"><span>Saldo saat ini</span><strong className="text-[#176B45]">{formatRupiah(saldo)}</strong></div>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="font-bold">Transaksi Terbaru</h2>
          <Link href="/transaksi" className="text-sm font-semibold text-[#176B45]">Lihat semua</Link>
        </div>
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">Belum ada transaksi bulan ini.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr><th className="px-5 py-3">Nomor</th><th className="px-5 py-3">Tanggal</th><th className="px-5 py-3">Keterangan</th><th className="px-5 py-3 text-right">Jumlah</th></tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((row) => (
                  <tr key={row.id} className="border-t">
                    <td className="px-5 py-3 font-medium">{row.transaction_number}</td>
                    <td className="px-5 py-3">{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date(`${row.transaction_date}T00:00:00`))}</td>
                    <td className="px-5 py-3">{row.description}</td>
                    <td className={`px-5 py-3 text-right font-bold ${row.type === "pemasukan" ? "text-green-700" : "text-red-700"}`}>
                      {row.type === "pemasukan" ? "+" : "-"}{formatRupiah(Number(row.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
