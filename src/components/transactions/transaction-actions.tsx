"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export function TransactionActions({
  id,
  status,
  type,
  receiptPath,
}: {
  id: string;
  status: string;
  type: string;
  receiptPath: string | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    if (!confirm("Batalkan transaksi ini? Saldo akan dihitung ulang.")) return;
    setLoading(true);
    setError("");
    const { error: rpcError } = await createClient().rpc("cancel_transaction", { p_transaction_id: id });
    if (rpcError) setError("Transaksi gagal dibatalkan.");
    else router.refresh();
    setLoading(false);
  }

  async function viewReceipt() {
    if (!receiptPath) return;
    const { data, error } = await createClient().storage
      .from("transaction-proofs")
      .createSignedUrl(receiptPath, 300);
    if (error || !data?.signedUrl) setError("Bukti transaksi tidak dapat dibuka.");
    else window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="mt-6 border-t pt-5">
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {receiptPath && <button onClick={viewReceipt} className="h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Lihat Bukti</button>}
        {status === "aktif" && (
          <>
            <button onClick={() => router.push(`/${type === "pemasukan" ? "pemasukan" : "pengeluaran"}/${id}/ubah`)} className="h-10 rounded-lg border border-[#176B45] px-4 text-sm font-semibold text-[#176B45]">Ubah</button>
            <button disabled={loading} onClick={cancel} className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Memproses..." : "Batalkan Transaksi"}</button>
          </>
        )}
      </div>
    </div>
  );
}
