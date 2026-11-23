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

export function FinanceChart({
  data,
}: {
  data: Array<{ bulan: string; pemasukan: number; pengeluaran: number }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="bulan" />
        <YAxis tickFormatter={(value) => `${Math.round(Number(value) / 1000)} rb`} />
        <Tooltip formatter={(value) => formatRupiah(Number(value))} />
        <Legend />
        <Bar name="Pemasukan" dataKey="pemasukan" fill="#34A853" radius={[5, 5, 0, 0]} />
        <Bar name="Pengeluaran" dataKey="pengeluaran" fill="#dc2626" radius={[5, 5, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

