-- Lunico Amore SKU Master Hub (Standalone Database)
-- Run this in your NEW Supabase Project -> SQL Editor

create extension if not exists pgcrypto;

-- 1. Global Metal Rates
create table if not exists metal_rates (
  id int primary key default 1,
  rate_925 numeric not null default 10.05,
  rate_14k numeric not null default 534.11,
  rate_18k numeric not null default 684.75,
  updated_at timestamptz default now()
);

insert into metal_rates (id, rate_925, rate_14k, rate_18k)
values (1, 10.05, 534.11, 684.75)
on conflict (id) do nothing;

-- 2. Master SKUs
create table if not exists skus (
  id uuid primary key default gen_random_uuid(),
  sku_code text unique not null,
  onshelf text not null default 'Y',
  type text not null default 'Ring',
  ad_number text default '',
  photo_filename text default '',
  photo_url text default '',
  name_zh text not null,
  description text default '',
  remarks text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. SKU Variants (Carat & Costing)
create table if not exists sku_variants (
  id uuid primary key default gen_random_uuid(),
  sku_id uuid not null references skus(id) on delete cascade,
  variant_label text not null default '1.00ct',
  cut text default '',
  setting_style text default '',
  stones jsonb not null default '[]'::jsonb,
  setting_fee numeric default 0,
  craft_fee numeric default 0,
  w925 numeric default 0,
  w14k numeric default 0,
  w18k numeric default 0,
  sell925 numeric default 0,
  sell14k numeric default 0,
  sell18k numeric default 0,
  specification text default '',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Enable RLS (Open to authenticated/anon client when protected by App Passcode, or tighten with Auth later)
alter table metal_rates enable row level security;
alter table skus enable row level security;
alter table sku_variants enable row level security;

create policy "Allow all on metal_rates" on metal_rates for all using (true) with check (true);
create policy "Allow all on skus" on skus for all using (true) with check (true);
create policy "Allow all on sku_variants" on sku_variants for all using (true) with check (true);
