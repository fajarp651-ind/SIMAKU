"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  BookOpenText,
  ChevronRight,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  Tags,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

const navigation = [
  { href: "/dasbor", label: "Dasbor", icon: LayoutDashboard },
  { href: "/pemasukan", label: "Pemasukan", icon: TrendingUp },
  { href: "/pengeluaran", label: "Pengeluaran", icon: TrendingDown },
  { href: "/kategori", label: "Kategori", icon: Tags },
  { href: "/transaksi", label: "Riwayat Transaksi", icon: ReceiptText },
  { href: "/laporan", label: "Laporan Keuangan", icon: BarChart3 },
  { href: "/aktivitas", label: "Riwayat Aktivitas", icon: BookOpenText },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

export function AppShell({
  children,
  userName,
}: {
  children: React.ReactNode;
  userName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    try {
      await createClient().auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      router.replace("/login");
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-[#263238]">
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col bg-[#176B45] text-white transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[88px] items-center gap-3 border-b border-white/10 px-5">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[#176B45]">
            <CircleDollarSign size={27} />
          </div>
          <div>
            <div className="text-lg font-bold">SIMAKU</div>
            <div className="text-xs text-white/75">MI Islamiyah 2 Penganten</div>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-white text-[#176B45] shadow-sm" : "text-white/85 hover:bg-white/10"
                }`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {active && <ChevronRight className="ml-auto" size={16} />}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={logout}
          className="mx-3 mb-5 flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-red-100 hover:bg-white/10"
        >
          <LogOut size={19} />
          Keluar
        </button>
      </aside>

      {open && (
        <button
          aria-label="Tutup menu"
          className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="lg:pl-[272px]">
        <header className="no-print sticky top-0 z-20 flex h-[72px] items-center border-b border-[#e5e7eb] bg-white px-4 shadow-sm md:px-8">
          <button className="mr-3 rounded-lg p-2 hover:bg-gray-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Menu size={22} />
          </button>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold">{userName || "Pengguna"}</div>
              <div className="text-xs text-gray-500">Bendahara</div>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#dff1e7] font-bold text-[#176B45]">
              {(userName || "P").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

