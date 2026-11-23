"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { transactionSchema } from "@/lib/validations";
import type { Category } from "@/types/database";

export function TransactionForm({
  type,
  transaction,
}: {
  type: "pemasukan" | "pengeluaran";
  transaction?: {
    id: string;
    transaction_date: string;
    category_id: string;
    amount: number;
    source_or_recipient: string;
    description: string;
  };
}) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [form, setForm] = useState({
    transaction_date: transaction?.transaction_date || new Date().toISOString().slice(0, 10),
    category_id: transaction?.category_id || "",
    amount: transaction?.amount?.toString() || "",
    source_or_recipient: transaction?.source_or_recipient || "",
    description: transaction?.description || "",
  });

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("categories")
      .select("*")
      .eq("type", type)
      .eq("is_active", true)
      .order("name")
      .then(({ data }) => setCategories((data || []) as Category[]));
  }, [type]);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const result = transactionSchema.safeParse({ ...form, type });
    if (!result.success) {
      setError(result.error.issues[0]?.message || "Silakan periksa kembali formulir.");
      return;
    }
    if (receipt) {
      if (!["image/jpeg", "image/png", "application/pdf"].includes(receipt.type)) {
        setError("Bukti transaksi hanya boleh berupa JPG, PNG, atau PDF.");
        return;
      }
      if (receipt.size > 5 * 1024 * 1024) {
        setError("Ukuran bukti transaksi maksimal 5 MB.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sesi masuk telah berakhir.");

      let receiptPath: string | null = null;
      if (receipt) {
        const extension = receipt.name.split(".").pop()?.toLowerCase() || "file";
        const path = `${auth.user.id}/${crypto.randomUUID()}.${extension}`;
        const upload = await supabase.storage.from("transaction-proofs").upload(path, receipt, { upsert: false });
        if (upload.error) throw new Error("Bukti transaksi gagal diunggah.");
        receiptPath = path;
      }

      if (transaction) {
        const { error: updateError } = await supabase.rpc("update_transaction", {
          p_transaction_id: transaction.id,
          p_category_id: result.data.category_id,
          p_transaction_date: result.data.transaction_date,
          p_amount: result.data.amount,
          p_source_or_recipient: result.data.source_or_recipient,
          p_description: result.data.description,
          p_receipt_path: receiptPath,
        });
        if (updateError) throw new Error(updateError.message);
        setSuccess("Data transaksi berhasil diperbarui.");
      } else {
        const { error: createError } = await supabase.rpc("create_transaction", {
          p_type: type,
          p_category_id: result.data.category_id,
          p_transaction_date: result.data.transaction_date,
          p_amount: result.data.amount,
          p_source_or_recipient: result.data.source_or_recipient,
          p_description: result.data.description,
          p_receipt_path: receiptPath,
        });
        if (createError) {
          const message = createError.message.includes("Saldo tidak mencukupi")
            ? "Saldo tidak mencukupi."
            : createError.message;
          throw new Error(message);
        }
        setSuccess(type === "pemasukan" ? "Pemasukan berhasil disimpan." : "Pengeluaran berhasil disimpan.");
      }

      setTimeout(() => router.push(type === "pemasukan" ? "/pemasukan" : "/pengeluaran"), 700);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Terjadi kesalahan saat menyimpan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 rounded-xl border border-gray-100 bg-white p-5 shadow-sm md:grid-cols-2">
      <div>
        <label className="mb-1.5 block text-sm font-semibold">Tanggal {type === "pemasukan" ? "Pemasukan" : "Pengeluaran"}</label>
        <input type="date" value={form.transaction_date} onChange={(event) => update("transaction_date", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold">Kategori</label>
        <select value={form.category_id} onChange={(event) => update("category_id", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3">
          <option value="">Pilih kategori</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold">{type === "pemasukan" ? "Sumber Dana" : "Penerima atau Tujuan"}</label>
        <input value={form.source_or_recipient} onChange={(event) => update("source_or_recipient", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" placeholder={type === "pemasukan" ? "Contoh: Dana BOS" : "Contoh: Toko ABC"} />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-semibold">Jumlah Uang</label>
        <input type="number" min="1" step="0.01" value={form.amount} onChange={(event) => update("amount", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" placeholder="0" />
      </div>
      <div className="md:col-span-2">
        <label className="mb-1.5 block text-sm font-semibold">Keterangan</label>
        <textarea value={form.description} onChange={(event) => update("description", event.target.value)} className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2" placeholder="Tuliskan keterangan transaksi" />
      </div>
      <div className="md:col-span-2">
        <label className="mb-1.5 block text-sm font-semibold">Bukti Transaksi</label>
        <label className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 text-sm text-gray-500 hover:border-[#34A853]">
          <Upload size={20} />
          {receipt ? receipt.name : "Pilih JPG, PNG, atau PDF (maksimal 5 MB)"}
          <input type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" className="hidden" onChange={(event) => setReceipt(event.target.files?.[0] || null)} />
        </label>
      </div>
      {error && <div className="md:col-span-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div className="md:col-span-2 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{success}</div>}
      <div className="flex gap-3 md:col-span-2">
        <button type="submit" disabled={loading} className="flex h-11 items-center gap-2 rounded-lg bg-[#176B45] px-5 font-semibold text-white disabled:opacity-60">
          {loading && <LoaderCircle className="animate-spin" size={18} />}
          {transaction ? "Simpan Perubahan" : "Simpan"}
        </button>
        <button type="button" onClick={() => router.back()} className="h-11 rounded-lg border border-gray-300 px-5 font-semibold">Batal</button>
      </div>
    </form>
  );
}
