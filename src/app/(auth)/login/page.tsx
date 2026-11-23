"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleDollarSign, Eye, EyeOff, LoaderCircle } from "lucide-react";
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
    <main className="grid min-h-screen place-items-center bg-[#eef4f0] px-4">
      <section className="w-full max-w-md rounded-2xl border border-white bg-white p-6 shadow-xl shadow-[#176B45]/10 sm:p-9">
        <div className="mb-8 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#176B45] text-white shadow-lg">
            <CircleDollarSign size={38} />
          </div>
          <h1 className="mt-4 text-3xl font-bold text-[#176B45]">SIMAKU</h1>
          <p className="mt-1 text-sm text-gray-600">MI Islamiyah 2 Penganten</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full rounded-lg border border-gray-300 px-3 outline-none focus:border-[#34A853] focus:ring-2 focus:ring-[#34A853]/15"
              placeholder="bendahara@sekolah.id"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Kata Sandi</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 w-full rounded-lg border border-gray-300 px-3 pr-12 outline-none focus:border-[#34A853] focus:ring-2 focus:ring-[#34A853]/15"
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-3 text-gray-500"
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
              </button>
            </div>
          </div>
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <button
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#176B45] font-semibold text-white hover:bg-[#125737] disabled:opacity-60"
          >
            {loading && <LoaderCircle className="animate-spin" size={18} />}
            {loading ? "Sedang masuk..." : "Masuk"}
          </button>
        </form>
        <a href="/lupa-kata-sandi" className="mt-5 block text-center text-sm font-medium text-[#176B45] hover:underline">
          Lupa kata sandi?
        </a>
      </section>
    </main>
  );
}

