-- プロファイル

-- PC機種マスタテーブル
create table public.pc_models (
  id uuid default gen_random_uuid() primary key,
  model_name text unique not null,
  manufacturer text,
  specs jsonb,
  image_path text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index idx_pc_models_model_name on public.pc_models(model_name);

-- 物理的な各PCのテーブル
create table public.pcs (
  id uuid default gen_random_uuid() primary key,
  model_id uuid references public.pc_models(id) on delete restrict not null,
  pc_number text unique not null,
  serial_number text unique,
  status text not null default 'available' check (status in ('available', 'maintenance', 'retired')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ユーザープロファイルと権限を管理するテーブル
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index idx_pcs_model_id on public.pcs(model_id);
create index idx_pcs_status on public.pcs(status);
create index idx_pcs_pc_number on public.pcs(pc_number);

-- 貸出申請テーブル
create table public.rental_requests (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  pc_id uuid references public.pcs(id) on delete restrict not null,
  
  -- 予約期間
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  
  -- ステータス（5状態のみ）
  status text not null default 'pending' check (
    status in ('pending', 'checked_out', 'overdue', 'returned', 'cancelled')
  ),
  
  -- タイムスタンプ
  requested_at timestamp with time zone default timezone('utc'::text, now()) not null,
  checked_out_at timestamp with time zone,
  returned_at timestamp with time zone,
  cancelled_at timestamp with time zone,
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  constraint valid_time_range check (end_time > start_time),
  constraint valid_duration check (
    extract(epoch from (end_time - start_time)) >= 3600 -- 1時間から
    and extract(epoch from (end_time - start_time)) <= 604800 -- 一週間
  ),
  constraint start_time_must_be_on_hour
  check (
    extract(minute from start_time) = 0 and extract(second from start_time) = 0
  ),
  constraint end_time_must_be_on_hour
  check (
    extract(minute from end_time) = 0 and extract(second from end_time) = 0
  )
);

create index idx_rental_requests_user_id on public.rental_requests(user_id);
create index idx_rental_requests_pc_id on public.rental_requests(pc_id);
create index idx_rental_requests_status on public.rental_requests(status);
create index idx_rental_requests_time_range on public.rental_requests(start_time, end_time);
create index idx_rental_requests_active on public.rental_requests(user_id, status) 
  where status in ('pending', 'checked_out', 'overdue');

-- pc-imagesバケットを作成
insert into storage.buckets (id, name, public)
values ('pc-images', 'pc-images', true);