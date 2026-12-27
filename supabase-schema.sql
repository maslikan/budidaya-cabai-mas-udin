-- Budidaya Cabai Mas Udin: tabel statistik kunjungan wilayah
create extension if not exists pgcrypto;

create table if not exists public.visitor_stats (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  country text not null default 'Tidak diketahui' check (char_length(country) <= 80),
  region text not null default 'Tidak diketahui' check (char_length(region) <= 100),
  city text not null default '' check (char_length(city) <= 100),
  latitude_approx numeric(10,7) not null check (latitude_approx between -90 and 90),
  longitude_approx numeric(10,7) not null check (longitude_approx between -180 and 180),
  method text not null check (method in ('ip','gps','weather')),
  accuracy_m integer,
  page_path text not null default '/' check (char_length(page_path) <= 160)
);

create index if not exists visitor_stats_created_at_idx on public.visitor_stats(created_at desc);
create index if not exists visitor_stats_region_idx on public.visitor_stats(country,region,city);

alter table public.visitor_stats enable row level security;

-- Lepas kebijakan lama sebelum mengubah tipe kolom yang dipakainya.
drop policy if exists "public can insert anonymous visit stats" on public.visitor_stats;

-- Hanya akun Supabase yang diberi app_metadata.role = 'admin' boleh membaca dashboard.
drop policy if exists "only admins can read visit stats" on public.visitor_stats;
create policy "only admins can read visit stats"
on public.visitor_stats for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

revoke all on public.visitor_stats from public;
grant insert on public.visitor_stats to anon;
grant select on public.visitor_stats to authenticated;

-- Migrasi dijalankan sebelum policy dibuat agar ALTER TYPE tidak terkunci policy.
alter table public.visitor_stats alter column latitude_approx type numeric(10,7);
alter table public.visitor_stats alter column longitude_approx type numeric(10,7);
alter table public.visitor_stats add column if not exists accuracy_m integer;
alter table public.visitor_stats drop constraint if exists visitor_stats_method_check;
alter table public.visitor_stats add constraint visitor_stats_method_check check (method in ('ip','gps','weather'));

-- Pengunjung hanya boleh menambahkan catatan statistik; tidak boleh membaca/mengubah/menghapus.
create policy "public can insert anonymous visit stats"
on public.visitor_stats for insert to anon
with check (
  method in ('ip','gps','weather')
  and latitude_approx between -90 and 90
  and longitude_approx between -180 and 180
  and char_length(country) <= 80
  and char_length(region) <= 100
  and char_length(city) <= 100
  and char_length(page_path) <= 160
);
