create extension if not exists "pgcrypto";
-- updated_at自動更新
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at before update on public.pc_models
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.pcs
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.rental_requests
  for each row execute function public.handle_updated_at();

-- 1. アクティブな申請が既に存在するかチェック
create or replace function public.check_active_rental(p_user_id uuid)
returns boolean as $$
declare
  active_count int;
begin
  select count(*) into active_count
  from public.rental_requests
  where user_id = p_user_id
    and status in ('pending', 'checked_out', 'overdue');
  
  return active_count = 0;
end;
$$ language plpgsql security definer;

comment on function public.check_active_rental is 
  'ユーザーがアクティブな申請を持っていないかチェック。持っていなければtrue';

-- 2. PC貸出期間の重複チェック
create or replace function public.check_rental_conflict(
  p_pc_id uuid,
  p_start_time timestamp with time zone,
  p_end_time timestamp with time zone,
  p_exclude_request_id uuid default null
)
returns boolean as $$
declare
  conflict_count int;
begin
  select count(*) into conflict_count
  from public.rental_requests
  where pc_id = p_pc_id
    and status in ('pending', 'checked_out', 'overdue')
    and (p_exclude_request_id is null or id != p_exclude_request_id)
    and (start_time, end_time) overlaps (p_start_time, p_end_time);
  
  return conflict_count = 0;
end;
$$ language plpgsql security definer;

-- 変更箇所：
-- 管理者判定
create or replace function public.is_admin()
returns boolean as $$
begin
  return exists (
    select 1
    from public.profiles
    where id = auth.uid() -- 今アクセスしているユーザーのID
    and role = 'admin'    -- 役割が 'admin' かどうか
  );
end;
$$ language plpgsql security definer;

-- プロフィールの作成
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'user'); -- デフォルトは 'user' (一般)
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
---

comment on function public.check_rental_conflict is 
  '指定PCと期間の貸出競合をチェック。競合なしならtrue';

-- 3. 新規申請時のバリデーション
create or replace function public.validate_new_rental_request()
returns trigger as $$
begin
  -- アクティブな申請が既にある場合はエラー
  if not public.check_active_rental(new.user_id) then
    raise exception 'User already has an active rental request';
  end if;
  
  -- PCの貸出期間が重複している場合はエラー
  if not public.check_rental_conflict(new.pc_id, new.start_time, new.end_time) then
    raise exception 'PC is already reserved for this time period';
  end if;
  
  return new;
end;
$$ language plpgsql;

create trigger validate_rental_request before insert on public.rental_requests
  for each row execute function public.validate_new_rental_request();

comment on function public.validate_new_rental_request is 
  '新規申請時に重複をチェックするトリガー関数';