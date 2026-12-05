"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="auth-page grid min-h-screen place-items-center bg-[#f3f4f6] px-4">
      <div className="auth-card max-w-md rounded-xl bg-white p-8 text-center shadow">
        <h1 className="text-xl font-bold text-red-700">Terjadi Kesalahan Sistem</h1>
        <p className="mt-3 text-sm text-gray-600">Silakan coba lagi. Jika masalah berlanjut, periksa konfigurasi atau hubungi administrator.</p>
        <button onClick={reset} className="mt-5 h-11 rounded-lg bg-[#176B45] px-5 font-semibold text-white">Coba Lagi</button>
      </div>
    </main>
  );
}
