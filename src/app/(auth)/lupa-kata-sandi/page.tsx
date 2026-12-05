"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/pengaturan`,
      });
      setMessage("Jika email terdaftar, tautan pemulihan telah dikirim.");
    } catch {
      setError("Pemulihan kata sandi tidak dapat diproses.");
    }
  }

  return (
    <main className="auth-page relative grid min-h-screen place-items-center bg-[#eef4f0] px-4">
      <form onSubmit={submit} className="auth-card w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-gray-100 bg-white p-1.5 shadow-sm">
            <Image src="/logo-sekolah.png" alt="Logo MI Islamiyah 2 Penganten" width={48} height={48} className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">SIMAKU</p>
            <h1 className="text-xl font-bold text-[#176B45]">Pemulihan Kata Sandi</h1>
          </div>
        </div>
        <p className="mt-2 text-sm text-gray-600">Masukkan email akun Anda untuk menerima tautan pemulihan.</p>
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-5 h-12 w-full rounded-lg border border-gray-300 px-3"
          placeholder="Email"
        />
        {message && <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
        {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="mt-4 h-12 w-full rounded-lg bg-[#176B45] font-semibold text-white">Kirim Tautan Pemulihan</button>
        <Link href="/login" className="mt-4 block text-center text-sm font-medium text-[#176B45]">Kembali ke halaman masuk</Link>
      </form>
    </main>
  );
}
