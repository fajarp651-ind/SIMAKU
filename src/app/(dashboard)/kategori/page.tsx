"use client";

import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import type { Category } from "@/types/database";

export default function CategoryPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"pemasukan" | "pengeluaran">("pemasukan");
  const [message, setMessage] = useState("");

  async function load() {
    const { data } = await createClient().from("categories").select("*").order("type").order("name");
    setCategories((data || []) as Category[]);
  }

  useEffect(() => {
    void createClient()
      .from("categories")
      .select("*")
      .order("type")
      .order("name")
      .then(({ data }) => setCategories((data || []) as Category[]));
  }, []);

  async function addCategory(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    if (name.trim().length < 2) {
      setMessage("Nama kategori minimal 2 karakter.");
      return;
    }
    const { error } = await createClient().from("categories").insert({ name: name.trim(), type, is_active: true });
    if (error) setMessage("Kategori tidak dapat disimpan.");
    else {
      setName("");
      setMessage("Kategori berhasil ditambahkan.");
      load();
    }
  }

  async function toggle(category: Category) {
    await createClient().from("categories").update({ is_active: !category.is_active }).eq("id", category.id);
    load();
  }

  const filtered = categories.filter((category) => category.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Kategori</h1><p className="mt-1 text-sm text-gray-500">Kelola kategori pemasukan dan pengeluaran</p></div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <form onSubmit={addCategory} className="h-fit rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold">Tambah Kategori</h2>
          <label className="mb-1.5 block text-sm font-semibold">Nama Kategori</label>
          <input value={name} onChange={(event) => setName(event.target.value)} className="h-11 w-full rounded-lg border border-gray-300 px-3" />
          <label className="mb-1.5 mt-4 block text-sm font-semibold">Jenis</label>
          <select value={type} onChange={(event) => setType(event.target.value as "pemasukan" | "pengeluaran")} className="h-11 w-full rounded-lg border border-gray-300 px-3">
            <option value="pemasukan">Pemasukan</option>
            <option value="pengeluaran">Pengeluaran</option>
          </select>
          {message && <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm">{message}</p>}
          <button className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#176B45] font-semibold text-white"><Plus size={18} /> Tambah</button>
        </form>
        <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="flex items-center border-b px-5 py-4">
            <Search size={18} className="mr-2 text-gray-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kategori" className="w-full outline-none" />
          </div>
          {filtered.length === 0 ? <div className="p-10 text-center text-sm text-gray-500">Tidak ada kategori.</div> : (
            <div className="divide-y">
              {filtered.map((category) => (
                <div key={category.id} className="flex items-center px-5 py-4">
                  <div><p className="font-semibold">{category.name}</p><p className="mt-1 text-xs text-gray-500">{category.type === "pemasukan" ? "Pemasukan" : "Pengeluaran"}</p></div>
                  <button onClick={() => toggle(category)} className={`ml-auto rounded-full px-3 py-1.5 text-xs font-semibold ${category.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {category.is_active ? "Aktif" : "Tidak Aktif"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
