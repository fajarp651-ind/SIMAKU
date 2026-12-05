import Link from "next/link";
import { CalendarDays, Plus, ReceiptText, TrendingDown, TrendingUp, WalletCards } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { FinanceChart } from "@/components/dashboard/finance-chart";
import { formatRupiah } from "@/lib/format";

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
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(now);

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
    { label: "Saldo Saat Ini", value: saldo, icon: WalletCards, iconBg: "bg-[#176B45]", iconColor: "text-white", valueColor: "text-[#176B45]", detail: "Saldo kas sekolah", isBalance: true },
    { label: "Pemasukan Bulan Ini", value: pemasukan, icon: TrendingUp, iconBg: "bg-green-100", iconColor: "text-green-700", valueColor: "text-green-700", detail: "Total uang masuk", isBalance: false },
    { label: "Pengeluaran Bulan Ini", value: pengeluaran, icon: TrendingDown, iconBg: "bg-red-100", iconColor: "text-red-700", valueColor: "text-red-700", detail: "Total uang keluar", isBalance: false },
    { label: "Transaksi Bulan Ini", value: rows.length, icon: ReceiptText, iconBg: "bg-blue-100", iconColor: "text-blue-700", valueColor: "text-blue-700", detail: "Transaksi tercatat", isCount: true, isBalance: false },
  ];

  return (
    <div className="dashboard-page space-y-6">
      <div className="dashboard-intro flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-sm font-semibold text-[#176B45]">Ringkasan keuangan</p>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Selamat datang di SIMAKU</h1>
          <p className="mt-1 text-sm text-gray-500">Pantau saldo, arus kas, dan transaksi keuangan sekolah.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-600">
            <CalendarDays size={17} className="text-[#176B45]" />
            <span className="capitalize">{monthLabel}</span>
          </div>
          <Link href="/pemasukan/tambah" className="dashboard-action flex h-10 items-center gap-2 rounded-lg bg-[#176B45] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#125737] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45]">
            <Plus size={18} aria-hidden="true" /> Catat Pemasukan
          </Link>
          <Link href="/pengeluaran/tambah" className="dashboard-action flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600">
            <Plus size={18} aria-hidden="true" /> Catat Pengeluaran
          </Link>
        </div>
      </div>

      <div className="dashboard-stats grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`dashboard-stat ${card.isBalance ? "dashboard-stat-balance" : ""} rounded-2xl border border-gray-100 bg-white p-5 shadow-sm`}>
              <div className="flex items-center justify-between">
                <div className={`grid h-11 w-11 place-items-center rounded-xl ${card.iconBg} ${card.iconColor}`}>
                  <Icon size={21} strokeWidth={2} aria-hidden="true" />
                </div>
                <span className="text-xs font-medium text-gray-400">{card.detail}</span>
              </div>
              <p className="mt-4 text-sm font-medium text-gray-500">{card.label}</p>
              <p className={`mt-1 text-xl font-bold tracking-tight ${card.valueColor}`}>
                {card.isCount ? card.value : formatRupiah(Number(card.value))}
              </p>
            </div>
          );
        })}
      </div>

      <div className="dashboard-panels grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="dashboard-enter dashboard-panel rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="font-bold text-gray-900">Arus Kas</h2>
            <p className="mt-1 text-xs text-gray-500">Perbandingan pemasukan dan pengeluaran selama enam bulan terakhir</p>
          </div>
          {chartTransactions && chartTransactions.length > 0 ? (
            <FinanceChart data={chartData} />
          ) : (
            <div className="grid h-70 place-items-center rounded-lg border border-dashed text-sm text-gray-500">
              Belum ada transaksi untuk ditampilkan.
            </div>
          )}
        </section>
        <section className="dashboard-enter dashboard-panel rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-gray-900">Ringkasan Keuangan</h2>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Saldo awal</span><strong>{formatRupiah(Number(school?.initial_balance || 0))}</strong></div>
            <div className="flex justify-between"><span className="text-gray-500">Pemasukan bulan ini</span><strong className="text-green-700">{formatRupiah(pemasukan)}</strong></div>
            <div className="flex justify-between"><span className="text-gray-500">Pengeluaran bulan ini</span><strong className="text-red-700">{formatRupiah(pengeluaran)}</strong></div>
            <hr />
            <div className="flex justify-between"><span>Saldo saat ini</span><strong className="text-[#176B45]">{formatRupiah(saldo)}</strong></div>
          </div>
        </section>
      </div>

      <section className="dashboard-transactions dashboard-enter overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-bold text-gray-900">Transaksi Terbaru</h2>
            <p className="mt-1 text-xs text-gray-500">Catatan transaksi pada {monthLabel}</p>
          </div>
          <Link href="/transaksi" className="text-sm font-semibold text-[#176B45] hover:underline">Lihat semua</Link>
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
