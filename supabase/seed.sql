SET session_replication_role = 'replica';

create extension if not exists "pgcrypto";

do $$
declare
  admin_uid uuid := 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  admin_email text := 'admin@example.com';
  admin_password text := 'admin123'; 
begin
  if not exists (select 1 from auth.users where id = admin_uid) then

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      admin_uid,
      'authenticated',
      'authenticated',
      admin_email,
      crypt(admin_password, gen_salt('bf')), 
      now(),
      null,
      now(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      now(),
      now(),
      '',
      '',
      '',
      ''
    );
    
    insert into auth.identities (
      id,
      user_id,
      provider_id,   
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      admin_uid,
      admin_uid,     
      format('{"sub":"%s","email":"%s"}', admin_uid::text, admin_email)::jsonb,
      'email',
      now(),
      now(),
      now()
    );

    insert into public.profiles (id, role)
    values (admin_uid, 'admin')
    on conflict (id) do update
    set role = 'admin'; 

  end if;
end $$;


-- PC機種登録
insert into public.pc_models (model_name, manufacturer, specs) values
  (
    'Surface Laptop Go 2',
    'Microsoft',
    '{"cpu": "Intel Core i5-1135G7", "ram": "8GB", "storage": "128GB SSD", "display": "12.4インチ"}'::jsonb
  ),
  (
    'IdeaPad Slim 370i',
    'Lenovo',
    '{"cpu": "Intel Core i5-1235U", "ram": "8GB", "storage": "256GB SSD", "display": "14インチ", "model_number": "82RK00BCJP"}'::jsonb
  ),
  (
    'Spectre x360 14',
    'HP',
    '{"cpu": "Intel Core i7-1255U", "ram": "16GB", "storage": "512GB SSD", "display": "13.5インチ", "model_number": "6F8L0PA-AAAB"}'::jsonb
  ),
  (
    'dynabook C7',
    'Dynabook',
    '{"cpu": "Intel Core i5-1135G7", "ram": "8GB", "storage": "256GB SSD", "display": "15.6インチ", "model_number": "P2C7VBEL"}'::jsonb
  ),
  (
    'TUF Dash F15',
    'ASUS',
    '{"cpu": "Intel Core i7-12650H", "ram": "16GB", "storage": "512GB SSD", "display": "15.6インチ", "gpu": "RTX 3060", "model_number": "FX517ZC"}'::jsonb
  );

-- PC個体登録
-- Surface Laptop Go 2 (3台)
insert into public.pcs (model_id, pc_number, status)
select id, 'PC-001', 'available' from public.pc_models where model_name = 'Surface Laptop Go 2'
union all
select id, 'PC-002', 'available' from public.pc_models where model_name = 'Surface Laptop Go 2'
union all
select id, 'PC-003', 'available' from public.pc_models where model_name = 'Surface Laptop Go 2'

union all

-- IdeaPad Slim 370i (2台)
select id, 'PC-004', 'available' from public.pc_models where model_name = 'IdeaPad Slim 370i'
union all
select id, 'PC-005', 'available' from public.pc_models where model_name = 'IdeaPad Slim 370i'

union all

-- Spectre x360 14 (1台)
select id, 'PC-006', 'available' from public.pc_models where model_name = 'Spectre x360 14'

union all

-- dynabook C7 (1台)
select id, 'PC-007', 'available' from public.pc_models where model_name = 'dynabook C7'

union all

-- TUF Dash F15 (1台)
select id, 'PC-008', 'available' from public.pc_models where model_name = 'TUF Dash F15';

-- トリガーを元の状態に戻す
SET session_replication_role = 'origin';