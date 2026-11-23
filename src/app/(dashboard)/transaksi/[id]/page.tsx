import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/components/dashboard/finance-chart";
import { TransactionActions } from "@/components/transactions/transaction-actions";

export default async function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("transactions")
    .select("*, categories(name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/transaksi" className="flex items-center gap-2 text-sm font-semibold text-[#176B45]"><ArrowLeft size={17} /> Kembali ke riwayat</Link>
      <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap justify-between gap-3">
          <div><p className="text-sm text-gray-500">Nomor Transaksi</p><h1 className="mt-1 text-xl font-bold">{data.transaction_number}</h1></div>
          <span className={`h-fit rounded-full px-3 py-1 text-xs font-semibold ${data.status === "aktif" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>{data.status}</span>
        </div>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div><dt className="text-sm text-gray-500">Jenis</dt><dd className="mt-1 font-semibold">{data.type === "pemasukan" ? "Pemasukan" : "Pengeluaran"}</dd></div>
          <div><dt className="text-sm text-gray-500">Tanggal</dt><dd className="mt-1 font-semibold">{new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(`${data.transaction_date}T00:00:00`))}</dd></div>
          <div><dt className="text-sm text-gray-500">Kategori</dt><dd className="mt-1 font-semibold">{(data.categories as unknown as { name?: string } | null)?.name || "-"}</dd></div>
          <div><dt className="text-sm text-gray-500">Jumlah</dt><dd className={`mt-1 text-lg font-bold ${data.type === "pemasukan" ? "text-green-700" : "text-red-700"}`}>{formatRupiah(Number(data.amount))}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-gray-500">Sumber atau Tujuan</dt><dd className="mt-1 font-semibold">{data.source_or_recipient}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-gray-500">Keterangan</dt><dd className="mt-1">{data.description}</dd></div>
        </dl>
        <TransactionActions id={data.id} status={data.status} type={data.type} receiptPath={data.receipt_path} />
      </section>
    </div>
  );
}
