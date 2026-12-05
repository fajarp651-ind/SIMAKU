# SIMAKU

Sistem Informasi Manajemen Keuangan Sekolah untuk MI Islamiyah 2 Penganten.

## Teknologi

- Next.js App Router
- TypeScript dan Tailwind CSS
- Supabase Authentication, PostgreSQL, Storage, dan Row Level Security
- Zod, Recharts, Lucide React
- Ekspor PDF dan Excel

## Instalasi

1. Masuk ke folder proyek.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env.local`.
4. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Jalankan `npm run dev`.

## Menyiapkan Supabase

1. Buat proyek Supabase baru.
2. Buka SQL Editor.
3. Jalankan seluruh isi `supabase/migrations/202611230001_initial_schema.sql`.
4. Buat akun bendahara melalui Authentication -> Users -> Add user.
5. Pastikan profil pengguna terbentuk otomatis melalui trigger.
6. Aktifkan konfirmasi email sesuai kebijakan sekolah.

## Variabel Lingkungan

```text
NEXT_PUBLIC_SUPABASE_URL=https://project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=kunci-publik-publishable-supabase
```

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` pada kode Next.js atau variabel lingkungan yang diawali `NEXT_PUBLIC`.

## Perintah

- Pengembangan: `npm run dev`
- Pemeriksaan lint: `npm run lint`
- Build produksi: `npm run build`
- Menjalankan build: `npm run start`

## Deployment

Unggah proyek ke layanan Node.js seperti Vercel atau server sekolah, lalu isi variabel lingkungan pada pengaturan deployment. Pastikan migration SQL sudah dijalankan pada proyek Supabase produksi.

## Backup Database

- Gunakan Supabase Dashboard -> Database -> Backups untuk backup terkelola.
- Untuk backup manual, gunakan Supabase CLI atau `pg_dump` melalui koneksi database yang aman.
- Simpan backup di lokasi aman dengan akses terbatas.

## Mengelola Transaksi

- Pengguna harus masuk terlebih dahulu untuk membuka dasbor dan halaman aplikasi.
- Ubah transaksi pemasukan atau pengeluaran dari tombol **Ubah** di daftar transaksi.
- Tombol **Hapus** membatalkan transaksi dan mengeluarkannya dari perhitungan saldo, tetapi catatan tetap disimpan di riwayat audit demi jejak keuangan. Transaksi yang dibatalkan tidak dapat diubah kembali.

## Keamanan

Database dilindungi Row Level Security. Bukti transaksi disimpan pada bucket privat dan diakses menggunakan signed URL. Operasi transaksi menggunakan fungsi PostgreSQL serta pemeriksaan saldo dan locking server.
