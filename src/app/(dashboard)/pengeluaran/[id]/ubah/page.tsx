import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TransactionForm } from "@/components/transactions/transaction-form";

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.from("transactions").select("*").eq("id", id).eq("type", "pengeluaran").eq("status", "aktif").maybeSingle();
  if (!data) notFound();
  return <div className="space-y-6"><div><h1 className="text-2xl font-bold">Ubah Pengeluaran</h1></div><TransactionForm type="pengeluaran" transaction={data} /></div>;
}
