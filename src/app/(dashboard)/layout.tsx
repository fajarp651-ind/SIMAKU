import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f3f4f6] px-4">
        <div className="max-w-lg rounded-xl bg-white p-8 shadow">
          <h1 className="text-xl font-bold text-[#176B45]">Konfigurasi Supabase Diperlukan</h1>
          <p className="mt-3 text-sm leading-7 text-gray-600">
            Salin <strong>.env.example</strong> menjadi <strong>.env.local</strong>, lalu isi URL dan
            kunci publik Supabase. Jalankan migration SQL sebelum menggunakan aplikasi.
          </p>
        </div>
      </main>
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  return <AppShell userName={profile?.full_name || user.email?.split("@")[0] || "Pengguna"}>{children}</AppShell>;
}

