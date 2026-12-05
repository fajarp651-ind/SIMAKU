"use client";

import {
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/format";

export function FinanceChart({
  data,
}: {
  data: Array<{ bulan: string; pemasukan: number; pengeluaran: number }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="bulan" stroke="var(--chart-grid)" tick={{ fill: "var(--chart-label)", fontSize: 12 }} />
        <YAxis stroke="var(--chart-grid)" tick={{ fill: "var(--chart-label)", fontSize: 12 }} tickFormatter={(value) => `${Math.round(Number(value) / 1000)} rb`} />
        <Tooltip
          formatter={(value) => formatRupiah(Number(value))}
          contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border)", borderRadius: 12, color: "var(--foreground)" }}
          labelStyle={{ color: "var(--foreground)" }}
          itemStyle={{ color: "var(--foreground)" }}
        />
        <Legend wrapperStyle={{ color: "var(--chart-label)" }} />
        <Bar name="Pemasukan" dataKey="pemasukan" fill="#34A853" radius={[5, 5, 0, 0]} />
        <Bar name="Pengeluaran" dataKey="pengeluaran" fill="#dc2626" radius={[5, 5, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}