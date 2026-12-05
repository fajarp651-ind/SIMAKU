"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { loginSchema } from "@/lib/validations";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      setError(result.error.issues[0]?.message || "Periksa kembali formulir.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: result.data.email,
        password: result.data.password,
      });
      if (authError) throw new Error("Email atau kata sandi tidak sesuai.");
      router.replace("/dasbor");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page relative grid min-h-screen place-items-center overflow-hidden bg-[#f3f7f4] px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#176B45]/[0.07] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 -right-20 h-96 w-96 rounded-full bg-emerald-300/20 blur-3xl" />
      <section className="auth-card relative w-full max-w-md rounded-3xl border border-white/80 bg-white p-6 shadow-2xl shadow-[#176B45]/10 sm:p-9">
        <div className="mb-8 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-gray-100 bg-white p-2 shadow-lg shadow-[#176B45]/10">
            <Image src="/logo-sekolah.png" alt="Logo MI Islamiyah 2 Penganten" width={72} height={72} priority className="h-full w-full object-contain" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#176B45]">Keuangan Sekolah</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">Selamat datang</h1>
          <p className="mt-2 text-sm text-gray-600">Masuk ke SIMAKU MI Islamiyah 2 Penganten</p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-gray-800">Email</label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full rounded-xl border border-gray-300 px-3.5 outline-none transition placeholder:text-gray-400 focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10"
              placeholder="bendahara@sekolah.id"
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-gray-800">Kata Sandi</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 w-full rounded-xl border border-gray-300 px-3.5 pr-12 outline-none transition placeholder:text-gray-400 focus:border-[#176B45] focus:ring-4 focus:ring-[#176B45]/10"
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-3 rounded-md p-0.5 text-gray-500 transition hover:text-[#176B45] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45]"
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
              </button>
            </div>
          </div>
          {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <button
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#176B45] font-semibold text-white shadow-sm shadow-[#176B45]/15 transition hover:bg-[#125737] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />}
            {loading ? "Sedang masuk..." : "Masuk"}
          </button>
        </form>
        <div className="mt-6 border-t border-gray-100 pt-5 text-center">
          <Link href="/lupa-kata-sandi" className="text-sm font-semibold text-[#176B45] underline-offset-4 hover:underline">
            Lupa kata sandi?
          </Link>
        </div>
      </section>
      <p className="absolute bottom-4 text-center text-xs text-gray-500">SIMAKU · Sistem Informasi Manajemen Keuangan Sekolah</p>
    </main>
  );
}

