"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export default function SettingsPage() {
  const [form, setForm] = useState({
    school_name: "MI Islamiyah 2 Penganten",
    address: "",
    phone: "",
    email: "",
    principal_name: "",
    treasurer_name: "",
    initial_balance: "0",
    start_date: new Date().toISOString().slice(0, 10),
  });
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.from("school_profile").select("*").eq("id", 1).maybeSingle().then(({ data }) => {
      if (data) setForm({
        school_name: data.school_name || "",
        address: data.address || "",
        phone: data.phone || "",
        email: data.email || "",
        principal_name: data.principal_name || "",
        treasurer_name: data.treasurer_name || "",
        initial_balance: String(data.initial_balance || 0),
        start_date: data.start_date || new Date().toISOString().slice(0, 10),
      });
    });
    supabase.auth.getUser().then(({ data }) => {
      const userId = data.user?.id;
      if (userId) supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle().then(({ data: profile }) => setFullName(profile?.full_name || ""));
    });
  }, []);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function saveSchool(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    const balance = Number(form.initial_balance);
    if (!Number.isFinite(balance) || balance < 0) {
      setError("Saldo awal tidak valid.");
      return;
    }
    const supabase = createClient();
    const { error: saveError } = await supabase.from("school_profile").update({
      ...form,
      initial_balance: balance,
    }).eq("id", 1);
    if (saveError) setError("Pengaturan sekolah gagal disimpan.");
    else setMessage("Pengaturan sekolah berhasil disimpan.");
  }

  async function saveAccount(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Sesi masuk telah berakhir.");
      return;
    }
    const { error: profileError } = await supabase.from("profiles").update({ full_name: fullName.trim() }).eq("id", user.id);
    if (profileError) {
      setError("Nama pengguna gagal diperbarui.");
      return;
    }
    if (password) {
      if (password.length < 6) {
        setError("Kata sandi minimal 6 karakter.");
        return;
      }
      const { error: passwordError } = await supabase.auth.updateUser({ password });
      if (passwordError) {
        setError("Kata sandi gagal diperbarui.");
        return;
      }
    }
    setPassword("");
    setMessage("Pengaturan akun berhasil disimpan.");
  }

  async function uploadLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Logo harus JPG atau PNG dengan ukuran maksimal 5 MB.");
      return;
    }
    const supabase = createClient();
    const path = `logo.${file.name.split(".").pop()?.toLowerCase() || "png"}`;
    const { error: uploadError } = await supabase.storage.from("school-logos").upload(path, file, { upsert: true });
    if (uploadError) {
      setError("Logo gagal diunggah.");
      return;
    }
    const { data } = supabase.storage.from("school-logos").getPublicUrl(path);
    await supabase.from("school_profile").update({ logo_url: data.publicUrl }).eq("id", 1);
    setMessage("Logo sekolah berhasil diperbarui.");
  }

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Pengaturan</h1><p className="mt-1 text-sm text-gray-500">Kelola identitas sekolah dan akun pengguna</p></div>
      {message && <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>}
      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <form onSubmit={saveSchool} className="grid gap-5 rounded-xl border border-gray-100 bg-white p-5 shadow-sm md:grid-cols-2">
        <h2 className="font-bold md:col-span-2">Profil Sekolah</h2>
        <div><label className="mb-1.5 block text-sm font-semibold">Nama Sekolah</label><input value={form.school_name} onChange={(event) => update("school_name", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Nomor Telepon</label><input value={form.phone} onChange={(event) => update("phone", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div className="md:col-span-2"><label className="mb-1.5 block text-sm font-semibold">Alamat Sekolah</label><textarea value={form.address} onChange={(event) => update("address", event.target.value)} className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Email Sekolah</label><input type="email" value={form.email} onChange={(event) => update("email", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Nama Kepala Sekolah</label><input value={form.principal_name} onChange={(event) => update("principal_name", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Nama Bendahara</label><input value={form.treasurer_name} onChange={(event) => update("treasurer_name", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Saldo Awal</label><input type="number" min="0" step="0.01" value={form.initial_balance} onChange={(event) => update("initial_balance", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Tanggal Mulai Pencatatan</label><input type="date" value={form.start_date} onChange={(event) => update("start_date", event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Logo Sekolah</label><input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={uploadLogo} className="block w-full text-sm" /></div>
        <div className="md:col-span-2"><button className="h-11 rounded-lg bg-[#176B45] px-5 font-semibold text-white">Simpan Pengaturan Sekolah</button></div>
      </form>
      <form onSubmit={saveAccount} className="grid gap-5 rounded-xl border border-gray-100 bg-white p-5 shadow-sm md:grid-cols-2">
        <h2 className="font-bold md:col-span-2">Pengaturan Akun</h2>
        <div><label className="mb-1.5 block text-sm font-semibold">Nama Pengguna</label><input value={fullName} onChange={(event) => setFullName(event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" /></div>
        <div><label className="mb-1.5 block text-sm font-semibold">Kata Sandi Baru</label><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" placeholder="Kosongkan jika tidak diubah" /></div>
        <div className="md:col-span-2"><button className="h-11 rounded-lg bg-[#176B45] px-5 font-semibold text-white">Simpan Pengaturan Akun</button></div>
      </form>
    </div>
  );
}
