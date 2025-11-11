-- RLS有効化
alter table public.pc_models enable row level security;
alter table public.pcs enable row level security;
alter table public.rental_requests enable row level security;

-- PC
create policy "PC機種は全員が閲覧可能"
 on public.pc_models for select using (true);

create policy "PCは全員が閲覧可能"
  on public.pcs for select
  using (true);

-- 申請
create policy "自分の申請のみ閲覧可能"
  on public.rental_requests for select
  using (auth.uid() = user_id);

create policy "ユーザはレンタル申請を作成できる"
  on public.rental_requests for insert
  with check (auth.uid() = user_id);

create policy "ユーザはpending申請のみキャンセルできる"
 on public.rental_requests for update
 using(
    auth.uid() = user_id
    and status = 'pending'
 )
 with check (
    auth.uid() = user_id
    and status = 'cancelled'
 );