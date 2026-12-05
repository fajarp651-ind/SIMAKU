"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  BookOpenText,
  ChevronRight,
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
    <div className="app-shell min-h-screen bg-[#f3f4f6] text-[#263238]">
      <aside
        className={`app-sidebar no-print fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col text-white transition-transform duration-300 ease-out lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[88px] items-center gap-3 border-b border-white/10 px-5">
          <div className="app-brand-mark grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-sm">
            <Image src="/logo-sekolah.png" alt="Logo MI Islamiyah 2 Penganten" width={48} height={48} priority className="h-full w-full object-contain" />
          </div>
          <div>
            <div className="text-lg font-bold">SIMAKU</div>
            <div className="text-xs text-white/75">Keuangan Sekolah</div>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu">
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Navigasi utama" className="flex-1 space-y-1 px-3 py-5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`app-nav-link group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  active ? "bg-white text-[#176B45] shadow-sm" : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>
                {active && <ChevronRight className="ml-auto" size={16} aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={logout}
          className="mx-3 mb-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-100 transition-colors hover:bg-white/10 hover:text-white"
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
        <header className="app-header no-print sticky top-0 z-20 flex h-[72px] items-center border-b border-[#e5e7eb] bg-white/95 px-4 shadow-sm backdrop-blur md:px-8">
          <button className="mr-3 rounded-lg p-2 transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B45] lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Menu size={22} />
          </button>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold">{userName || "Pengguna"}</div>
              <div className="text-xs text-gray-500">Bendahara</div>
            </div>
            <div className="user-avatar grid h-10 w-10 place-items-center rounded-full bg-[#dff1e7] font-bold text-[#176B45] ring-2 ring-white">
              {(userName || "P").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

