"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { Download, Printer } from "lucide-react";

export function ReportActions({
  schoolName,
  rows,
  period,
  initialBalance,
  income,
  expense,
}: {
  schoolName: string;
  rows: Array<{ transaction_number: string; transaction_date: string; type: string; source_or_recipient: string; description: string; amount: number }>;
  period: string;
  initialBalance: number;
  income: number;
  expense: number;
}) {
  const format = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

  function exportPdf() {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.text(schoolName, 14, 18);
    doc.setFont("helvetica", "normal");
    doc.text("Laporan Keuangan Gabungan", 14, 26);
    doc.text(`Periode: ${period}`, 14, 34);
    doc.text(`Saldo awal: ${format(initialBalance)}  Pemasukan: ${format(income)}  Pengeluaran: ${format(expense)}`, 14, 42);
    autoTable(doc, {
      startY: 50,
      head: [["Tanggal", "Nomor", "Jenis", "Sumber/Tujuan", "Jumlah"]],
      body: rows.map((row) => [
        row.transaction_date,
        row.transaction_number,
        row.type === "pemasukan" ? "Pemasukan" : "Pengeluaran",
        row.source_or_recipient,
        format(row.type === "pemasukan" ? Number(row.amount) : -Number(row.amount)),
      ]),
    });
    doc.save("laporan-keuangan-simaku.pdf");
  }

  function exportExcel() {
    const sheet = XLSX.utils.json_to_sheet([
      { Keterangan: "Saldo Awal", Jumlah: initialBalance },
      { Keterangan: "Total Pemasukan", Jumlah: income },
      { Keterangan: "Total Pengeluaran", Jumlah: expense },
      { Keterangan: "Saldo Akhir", Jumlah: initialBalance + income - expense },
      {},
      ...rows.map((row) => ({
        Tanggal: row.transaction_date,
        Nomor: row.transaction_number,
        Jenis: row.type === "pemasukan" ? "Pemasukan" : "Pengeluaran",
        "Sumber atau Tujuan": row.source_or_recipient,
        Keterangan: row.description,
        Pemasukan: row.type === "pemasukan" ? Number(row.amount) : 0,
        Pengeluaran: row.type === "pengeluaran" ? Number(row.amount) : 0,
      })),
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Laporan");
    XLSX.writeFile(workbook, "laporan-keuangan-simaku.xlsx");
  }

  return (
    <div className="no-print flex gap-2">
      <button onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-lg border border-gray-300 px-4 text-sm font-semibold"><Printer size={17} /> Cetak</button>
      <button onClick={exportPdf} className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white"><Download size={17} /> Unduh PDF</button>
      <button onClick={exportExcel} className="flex h-10 items-center gap-2 rounded-lg bg-[#34A853] px-4 text-sm font-semibold text-white"><Download size={17} /> Unduh Excel</button>
    </div>
  );
}
