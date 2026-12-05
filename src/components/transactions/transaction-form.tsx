"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, LoaderCircle, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { formatRupiah } from "@/lib/format";
import { transactionSchema } from "@/lib/validations";
import type { Category } from "@/types/database";

function getLocalDate() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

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
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [form, setForm] = useState({
    transaction_date: transaction?.transaction_date || getLocalDate(),
    category_id: transaction?.category_id || "",
    amount: transaction?.amount?.toString() || "",
    source_or_recipient: transaction?.source_or_recipient || "",
    description: transaction?.description || "",
  });

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const { data, error: fetchError } = await createClient()
          .from("categories")
          .select("*")
          .eq("type", type)
          .eq("is_active", true)
          .order("name");
        if (!active) return;
        if (fetchError) {
          setCategoryError("Kategori gagal dimuat. Muat ulang halaman untuk mencoba kembali.");
          return;
        }
        setCategories((data || []) as Category[]);
      } catch {
        if (active) setCategoryError("Kategori gagal dimuat. Periksa koneksi lalu muat ulang halaman.");
      } finally {
        if (active) setLoadingCategories(false);
      }
    }

    void loadCategories();
    return () => {
      active = false;
    };
  }, [type, categoryRetry]);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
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
        if (updateError) {
          throw new Error(updateError.message.includes("Saldo tidak mencukupi")
            ? "Saldo tidak mencukupi untuk perubahan ini."
            : updateError.message);
        }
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
    <form onSubmit={submit} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-5 py-5 sm:px-7">
        <p className="text-sm font-semibold text-[#176B45]">Detail transaksi</p>
        <p className="mt-1 text-sm text-gray-500">Lengkapi informasi di bawah. Kolom bertanda wajib harus diisi.</p>
      </div>
      <div className="grid gap-x-6 gap-y-5 px-5 py-6 sm:grid-cols-2 sm:px-7">
        <div>
          <label htmlFor="transaction-date" className="mb-1.5 block text-sm font-semibold">Tanggal {type === "pemasukan" ? "Pemasukan" : "Pengeluaran"} <span className="text-red-600">*</span></label>
          <input id="transaction-date" type="date" required value={form.transaction_date} onChange={(event) => update("transaction_date", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3 outline-none transition focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10" />
        </div>
        <div>
          <label htmlFor="transaction-category" className="mb-1.5 block text-sm font-semibold">Kategori <span className="text-red-600">*</span></label>
          <select id="transaction-category" required disabled={loadingCategories || Boolean(categoryError) || categories.length === 0} value={form.category_id} onChange={(event) => update("category_id", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 outline-none transition focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500">
            <option value="">{loadingCategories ? "Memuat kategori..." : categories.length ? "Pilih kategori" : "Belum ada kategori aktif"}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          {categoryError && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-red-700" role="alert">
              <span>{categoryError}</span>
              <button type="button" onClick={() => {
                setLoadingCategories(true);
                setCategoryError("");
                setCategoryRetry((attempt) => attempt + 1);
              }} className="font-semibold underline underline-offset-2">Coba lagi</button>
            </div>
          )}
          {!loadingCategories && !categoryError && categories.length === 0 && <p className="mt-2 text-xs text-amber-700">Tambahkan kategori aktif sebelum mencatat transaksi.</p>}
        </div>
        <div>
          <label htmlFor="transaction-source" className="mb-1.5 block text-sm font-semibold">{type === "pemasukan" ? "Sumber Dana" : "Penerima atau Tujuan"} <span className="text-red-600">*</span></label>
          <input id="transaction-source" required value={form.source_or_recipient} onChange={(event) => update("source_or_recipient", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3 outline-none transition focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10" placeholder={type === "pemasukan" ? "Contoh: Dana BOS" : "Contoh: Toko ABC"} />
        </div>
        <div>
          <label htmlFor="transaction-amount" className="mb-1.5 block text-sm font-semibold">Jumlah Uang <span className="text-red-600">*</span></label>
          <input id="transaction-amount" type="number" min="1" step="0.01" required value={form.amount} onChange={(event) => update("amount", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3 outline-none transition focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10" placeholder="0" />
          <p aria-live="polite" className={`mt-2 text-sm font-semibold ${type === "pemasukan" ? "text-green-700" : "text-red-700"}`}>
            {form.amount && Number(form.amount) > 0 ? formatRupiah(Number(form.amount)) : "Masukkan nominal transaksi"}
          </p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="transaction-description" className="mb-1.5 block text-sm font-semibold">Keterangan <span className="text-red-600">*</span></label>
          <textarea id="transaction-description" required value={form.description} onChange={(event) => update("description", event.target.value)} className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 outline-none transition focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10" placeholder="Tuliskan tujuan atau rincian transaksi" />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-semibold">Bukti Transaksi <span className="font-normal text-gray-500">(opsional)</span></label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label htmlFor="transaction-receipt" className="flex min-h-14 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gray-300 px-4 text-sm text-gray-600 transition hover:border-[#176B45] hover:bg-green-50/50 focus-within:ring-4 focus-within:ring-[#176B45]/10">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-[#176B45]"><Upload size={19} aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{receipt ? receipt.name : "Pilih berkas bukti"}</span>
                <span className="block text-xs text-gray-500">JPG, PNG, atau PDF · Maksimal 5 MB</span>
              </span>
              <input id="transaction-receipt" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" className="sr-only" onClick={(event) => { event.currentTarget.value = ""; }} onChange={(event) => setReceipt(event.target.files?.[0] || null)} />
            </label>
            {receipt && (
              <button type="button" onClick={() => setReceipt(null)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45]">
                <X size={16} aria-hidden="true" /> Hapus berkas
              </button>
            )}
          </div>
        </div>
      </div>
      {(error || success) && (
        <div className={`mx-5 mb-5 flex items-start gap-3 rounded-xl px-4 py-3 text-sm sm:mx-7 ${error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`} role={error ? "alert" : "status"}>
          {error ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
          <span>{error || success}</span>
        </div>
      )}
      <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
        <button type="button" onClick={() => router.push(type === "pemasukan" ? "/pemasukan" : "/pengeluaran")} className="h-11 rounded-lg border border-gray-300 bg-white px-5 font-semibold text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45]">Batal</button>
        <button type="submit" disabled={loading || loadingCategories || Boolean(categoryError) || categories.length === 0} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#176B45] px-5 font-semibold text-white transition hover:bg-[#125737] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45] disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? <LoaderCircle className="animate-spin" size={18} /> : null}
          {loading ? "Menyimpan..." : transaction ? "Simpan Perubahan" : "Simpan Transaksi"}
        </button>
      </div>
    </form>
  );
}
