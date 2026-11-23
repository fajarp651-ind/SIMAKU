import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Masukkan email yang valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

export const transactionSchema = z.object({
  type: z.enum(["pemasukan", "pengeluaran"]),
  transaction_date: z.string().min(1, "Tanggal transaksi wajib diisi."),
  category_id: z.string().uuid("Pilih kategori yang valid."),
  amount: z.coerce.number().positive("Jumlah uang harus lebih besar dari nol."),
  source_or_recipient: z.string().trim().min(1, "Sumber atau tujuan wajib diisi."),
  description: z.string().trim().min(1, "Keterangan wajib diisi."),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter."),
  type: z.enum(["pemasukan", "pengeluaran"]),
  is_active: z.boolean(),
});

