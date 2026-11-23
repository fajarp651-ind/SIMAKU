import { createClient } from "@/lib/supabase/server";

export default async function ActivityPage() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.from("audit_logs").select("id, action, created_at, transaction_id, user_id").order("created_at", { ascending: false }).limit(200);

  return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-bold">Riwayat Aktivitas</h1><p className="mt-1 text-sm text-gray-500">Catatan perubahan penting sistem</p></div>
      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {!data?.length ? <div className="p-12 text-center text-sm text-gray-500">Belum ada aktivitas tercatat.</div> : (
          <div className="divide-y">{data.map((item) => (
            <div key={item.id} className="flex items-center px-5 py-4">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dff1e7] text-sm font-bold text-[#176B45]">A</div>
              <div className="ml-3"><p className="text-sm font-semibold">{item.action.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-gray-500">{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(item.created_at))}</p></div>
            </div>
          ))}</div>
        )}
      </section>
    </div>
  );
}
