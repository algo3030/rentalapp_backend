-- RLS有効化
alter table public.profiles enable row level security;
alter table public.pc_models enable row level security;
alter table public.pcs enable row level security;
alter table public.rental_requests enable row level security;

-- PC
create policy "PC機種は全員が閲覧可能"
 on public.pc_models for select 
 using (true);

create policy "PCは全員が閲覧可能"
  on public.pcs for select
  using (true);

-- 変更箇所
-- プロフィールの閲覧
create policy "プロフィールは自分または管理者が閲覧可能"
  on public.profiles for select
  using ( auth.uid() = id or public.is_admin() );
-- PCの数や機種の管理
create policy "管理者は機種マスタを操作可能"
  on public.pc_models for all -- ALLは select, insert, update, delete 全てを含む
  using ( public.is_admin() );

create policy "管理者はPC個体を操作可能"
  on public.pcs for all
  using ( public.is_admin() );

-- レンタルと返却の承認
create policy "管理者はすべての申請を閲覧可能"
  on public.rental_requests for select
  using ( public.is_admin() );

create policy "管理者は申請を更新可能"
  on public.rental_requests for update
  using ( public.is_admin() );

create policy "管理者は申請を削除可能"
  on public.rental_requests for delete
  using ( public.is_admin() );

---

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
