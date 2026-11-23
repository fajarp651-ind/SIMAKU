create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'bendahara' check (role in ('bendahara', 'administrator', 'kepala_sekolah')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.school_profile (
  id integer primary key default 1 check (id = 1),
  school_name text not null default 'MI Islamiyah 2 Penganten',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  logo_url text,
  principal_name text not null default '',
  treasurer_name text not null default '',
  initial_balance numeric(16,2) not null default 0 check (initial_balance >= 0),
  start_date date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.school_profile (id) values (1)
on conflict (id) do nothing;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('pemasukan', 'pengeluaran')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (name, type)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_number text not null unique,
  category_id uuid not null references public.categories(id),
  created_by uuid not null references auth.users(id),
  type text not null check (type in ('pemasukan', 'pengeluaran')),
  transaction_date date not null,
  amount numeric(16,2) not null check (amount > 0),
  source_or_recipient text not null,
  description text not null,
  receipt_path text,
  status text not null default 'aktif' check (status in ('aktif', 'dibatalkan')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id),
  user_id uuid references auth.users(id),
  action text not null,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_transactions_date on public.transactions(transaction_date desc);
create index if not exists idx_transactions_type on public.transactions(type);
create index if not exists idx_transactions_status on public.transactions(status);
create index if not exists idx_transactions_category on public.transactions(category_id);
create index if not exists idx_transactions_description on public.transactions using gin (to_tsvector('indonesian', description));

create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_school_updated_at on public.school_profile;
create trigger set_school_updated_at before update on public.school_profile
for each row execute function public.set_updated_at();

drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at before update on public.transactions
for each row execute function public.set_updated_at();

create or replace function public.current_balance()
returns numeric language sql stable security invoker as $$
  select coalesce((select initial_balance from public.school_profile where id = 1), 0)
       + coalesce((select sum(amount) from public.transactions
                   where status = 'aktif' and type = 'pemasukan'), 0)
       - coalesce((select sum(amount) from public.transactions
                   where status = 'aktif' and type = 'pengeluaran'), 0);
$$;

create or replace function public.create_transaction(
  p_type text,
  p_category_id uuid,
  p_transaction_date date,
  p_amount numeric,
  p_source_or_recipient text,
  p_description text,
  p_receipt_path text default null
)
returns public.transactions language plpgsql
security invoker
set search_path = public
as $$
declare
  v_category public.categories%rowtype;
  v_user uuid;
  v_result public.transactions%rowtype;
  v_number text;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'Autentikasi diperlukan'; end if;
  perform pg_advisory_xact_lock(hashtext('simaku_balance'));
  if p_type not in ('pemasukan', 'pengeluaran') then raise exception 'Jenis transaksi tidak valid'; end if;
  if p_amount <= 0 then raise exception 'Jumlah harus lebih besar dari nol'; end if;

  select * into v_category from public.categories
  where id = p_category_id and is_active = true and type = p_type;
  if v_category.id is null then raise exception 'Kategori tidak aktif atau tidak sesuai jenis transaksi'; end if;

  if p_type = 'pengeluaran' and public.current_balance() < p_amount then
    raise exception 'Saldo tidak mencukupi';
  end if;

  v_number := to_char(timezone('asia/jakarta', now()), 'YYYYMMDD') || '-'
              || upper(substr(gen_random_uuid()::text, 1, 8));

  insert into public.transactions (
    transaction_number, category_id, created_by, type, transaction_date,
    amount, source_or_recipient, description, receipt_path
  ) values (
    v_number, p_category_id, v_user, p_type, p_transaction_date,
    p_amount, btrim(p_source_or_recipient), btrim(p_description), p_receipt_path
  ) returning * into v_result;

  insert into public.audit_logs(transaction_id, user_id, action, new_data)
  values (v_result.id, v_user, 'membuat_transaksi', to_jsonb(v_result));

  return v_result;
end;
$$;

create or replace function public.update_transaction(
  p_transaction_id uuid,
  p_category_id uuid,
  p_transaction_date date,
  p_amount numeric,
  p_source_or_recipient text,
  p_description text,
  p_receipt_path text default null
)
returns public.transactions language plpgsql
security invoker
set search_path = public
as $$
declare
  v_old public.transactions%rowtype;
  v_category public.categories%rowtype;
  v_user uuid;
  v_updated public.transactions%rowtype;
  v_projected_balance numeric;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'Autentikasi diperlukan'; end if;
  perform pg_advisory_xact_lock(hashtext('simaku_balance'));
  if p_amount <= 0 then raise exception 'Jumlah harus lebih besar dari nol'; end if;

  select * into v_old from public.transactions where id = p_transaction_id;
  if v_old.id is null then raise exception 'Transaksi tidak ditemukan'; end if;
  if v_old.status <> 'aktif' then raise exception 'Transaksi dibatalkan tidak dapat diubah'; end if;

  select * into v_category from public.categories
  where id = p_category_id and is_active = true and type = v_old.type;
  if v_category.id is null then raise exception 'Kategori tidak aktif atau tidak sesuai jenis transaksi'; end if;

  v_projected_balance := public.current_balance();
  if v_old.type = 'pemasukan' then
    v_projected_balance := v_projected_balance - v_old.amount + p_amount;
  else
    v_projected_balance := v_projected_balance + v_old.amount - p_amount;
  end if;
  if v_projected_balance < 0 then raise exception 'Saldo tidak mencukupi'; end if;

  update public.transactions set
    category_id = p_category_id,
    transaction_date = p_transaction_date,
    amount = p_amount,
    source_or_recipient = btrim(p_source_or_recipient),
    description = btrim(p_description),
    receipt_path = coalesce(p_receipt_path, receipt_path)
  where id = p_transaction_id
  returning * into v_updated;

  insert into public.audit_logs(transaction_id, user_id, action, old_data, new_data)
  values (p_transaction_id, v_user, 'mengubah_transaksi', to_jsonb(v_old), to_jsonb(v_updated));

  return v_updated;
end;
$$;

create or replace function public.cancel_transaction(p_transaction_id uuid)
returns public.transactions language plpgsql
security invoker
set search_path = public
as $$
declare
  v_old public.transactions%rowtype;
  v_updated public.transactions%rowtype;
  v_user uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'Autentikasi diperlukan'; end if;
  perform pg_advisory_xact_lock(hashtext('simaku_balance'));

  select * into v_old from public.transactions where id = p_transaction_id;
  if v_old.id is null then raise exception 'Transaksi tidak ditemukan'; end if;
  if v_old.status = 'dibatalkan' then raise exception 'Transaksi sudah dibatalkan'; end if;

  update public.transactions set status = 'dibatalkan'
  where id = p_transaction_id returning * into v_updated;

  insert into public.audit_logs(transaction_id, user_id, action, old_data, new_data)
  values (p_transaction_id, v_user, 'membatalkan_transaksi',
          to_jsonb(v_old), to_jsonb(v_updated));

  return v_updated;
end;
$$;

alter table public.profiles enable row level security;
alter table public.school_profile enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.audit_logs enable row level security;

create policy "Pengguna melihat profil sendiri"
on public.profiles for select to authenticated using (id = auth.uid());

create policy "Pengguna memperbarui profil sendiri"
on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Pengguna terautentikasi melihat profil sekolah"
on public.school_profile for select to authenticated using (true);

create policy "Pengguna terautentikasi mengubah profil sekolah"
on public.school_profile for all to authenticated using (true) with check (true);

create policy "Pengguna terautentikasi melihat kategori"
on public.categories for select to authenticated using (true);

create policy "Pengguna terautentikasi mengelola kategori"
on public.categories for all to authenticated using (true) with check (true);

create policy "Pengguna terautentikasi melihat transaksi"
on public.transactions for select to authenticated using (true);

create policy "Pengguna terautentikasi membuat transaksi"
on public.transactions for insert to authenticated with check (created_by = auth.uid());

create policy "Pengguna terautentikasi mengubah transaksi"
on public.transactions for update to authenticated using (true) with check (true);

create policy "Pengguna terautentikasi melihat audit"
on public.audit_logs for select to authenticated using (true);

create policy "Pengguna terautentikasi membuat audit"
on public.audit_logs for insert to authenticated with check (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();

insert into public.categories(name, type) values
  ('Dana BOS', 'pemasukan'),
  ('Bantuan Pemerintah', 'pemasukan'),
  ('Sumbangan', 'pemasukan'),
  ('Dana Kegiatan', 'pemasukan'),
  ('Pemasukan Lainnya', 'pemasukan'),
  ('Alat Tulis Kantor', 'pengeluaran'),
  ('Kegiatan Sekolah', 'pengeluaran'),
  ('Pemeliharaan', 'pengeluaran'),
  ('Listrik dan Air', 'pengeluaran'),
  ('Perlengkapan Sekolah', 'pengeluaran'),
  ('Transportasi', 'pengeluaran'),
  ('Konsumsi', 'pengeluaran'),
  ('Pengeluaran Lainnya', 'pengeluaran')
on conflict(name, type) do nothing;

create or replace function public.audit_profile_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs(user_id, action, old_data, new_data)
  values (auth.uid(), tg_argv[0], to_jsonb(old), to_jsonb(new));
  return new;
end;
$$;

drop trigger if exists audit_school_profile on public.school_profile;
create trigger audit_school_profile after update on public.school_profile
for each row execute function public.audit_profile_change('mengubah_profil_sekolah');

drop trigger if exists audit_categories on public.categories;
create trigger audit_categories after update on public.categories
for each row execute function public.audit_profile_change('mengubah_kategori');

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('transaction-proofs', 'transaction-proofs', false, 5242880,
        array['image/jpeg','image/png','application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('school-logos', 'school-logos', true, 5242880,
        array['image/jpeg','image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Pengguna terautentikasi mengunggah bukti" on storage.objects;
create policy "Pengguna terautentikasi mengunggah bukti"
on storage.objects for insert to authenticated
with check (bucket_id = 'transaction-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Pemilik melihat bukti" on storage.objects;
create policy "Pemilik melihat bukti"
on storage.objects for select to authenticated
using (bucket_id = 'transaction-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Pengguna terautentikasi mengubah bukti" on storage.objects;
create policy "Pengguna terautentikasi mengubah bukti"
on storage.objects for update to authenticated
using (bucket_id = 'transaction-proofs' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'transaction-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Pengguna terautentikasi mengunggah logo" on storage.objects;
create policy "Pengguna terautentikasi mengunggah logo"
on storage.objects for all to authenticated
using (bucket_id = 'school-logos')
with check (bucket_id = 'school-logos');
