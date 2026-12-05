import Link from "next/link";

export default function NotFound() {
  return (
    <main className="themed-page grid min-h-screen place-items-center bg-[#f3f4f6] px-4">
      <div className="text-center">
        <p className="text-7xl font-bold text-[#176B45]">404</p>
        <h1 className="mt-4 text-xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-gray-500">Halaman yang Anda buka tidak tersedia.</p>
        <Link href="/dasbor" className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#176B45] px-5 font-semibold text-white">Kembali ke Dasbor</Link>
      </div>
    </main>
  );
}
