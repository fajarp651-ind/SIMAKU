"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export function TransactionActions({
  id,
  status,
  type,
  receiptPath,
  compact = false,
}: {
  id: string;
  status: string;
  type: "pemasukan" | "pengeluaran";
  receiptPath: string | null;
  compact?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    if (!confirm("Hapus transaksi ini dari perhitungan saldo? Transaksi akan ditandai dibatalkan dan tetap tersimpan di riwayat audit.")) return;
    setLoading(true);
    setError("");
    try {
      const { error: rpcError } = await createClient().rpc("cancel_transaction", { p_transaction_id: id });
      if (rpcError) setError("Transaksi gagal dihapus. Periksa koneksi atau coba lagi.");
      else router.refresh();
    } catch {
      setError("Transaksi gagal dihapus. Periksa koneksi atau coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function viewReceipt() {
    if (!receiptPath) return;
    try {
      const { data, error } = await createClient().storage
        .from("transaction-proofs")
        .createSignedUrl(receiptPath, 300);
      if (error || !data?.signedUrl) setError("Bukti transaksi tidak dapat dibuka.");
      else window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      setError("Bukti transaksi tidak dapat dibuka.");
    }
  }

  return (
    <div className={compact ? "flex flex-col gap-2" : "mt-6 border-t pt-5"}>
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className={`flex flex-wrap gap-2 ${compact ? "justify-end" : "gap-3"}`}>
        {receiptPath && <button onClick={viewReceipt} className="h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Lihat Bukti</button>}
        {status === "aktif" && (
          <>
            <button type="button" onClick={() => router.push(`/${type}/${id}/ubah`)} className="h-9 rounded-lg border border-[#176B45] px-3 text-sm font-semibold text-[#176B45] transition hover:bg-green-50">Ubah</button>
            <button type="button" disabled={loading} onClick={cancel} className="h-9 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60">{loading ? "Memproses..." : compact ? "Hapus" : "Hapus Transaksi"}</button>
          </>
        )}
      </div>
    </div>
  );
}
