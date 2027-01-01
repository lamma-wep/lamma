-- ============================================================================
-- لمّة — v12: رقم المطعم السري بيتولّد عند الموافقة على المطعم
-- شغّله بعد v11. آمن لو اتشغّل أكتر من مرة.
-- ============================================================================
begin;

-- ---------------------------------------------------------------------------
-- 1) توليد رقم قصير للمطعم (لو مفيش رقم)، مع ضمان إنه مش مستخدم قبل كده
-- ---------------------------------------------------------------------------
create or replace function public.assign_store_code(p_restaurant text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_code text;
  v_try  int := 0;
begin
  select nullif(btrim(store_code), '') into v_code
    from public.restaurant_settings where restaurant_id = p_restaurant;

  if v_code is not null then return v_code; end if;

  loop
    v_try := v_try + 1;
    if v_try > 400 then
      raise exception 'مش قادر أولّد رقم مطعم جديد دلوقتي، جرّب تاني';
    end if;
    -- ٤ أرقام في الأول، ولو الأرقام خلصت نكمّل ٥ أرقام
    if v_try <= 60 then
      v_code := (1000 + floor(random() * 9000))::int::text;
    else
      v_code := (10000 + floor(random() * 90000))::int::text;
    end if;
    exit when not exists (select 1 from public.restaurant_settings where store_code = v_code);
  end loop;

  update public.restaurant_settings set store_code = v_code where restaurant_id = p_restaurant;
  if not found then
    insert into public.restaurant_settings (restaurant_id, store_code, is_open, accepting)
    values (p_restaurant, v_code, true, true);
  end if;
  return v_code;
end $$;

revoke all on function public.assign_store_code(text) from public, anon;
grant execute on function public.assign_store_code(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2) مفتاح تلقائي: أول ما المطعم يتوافق عليه، الرقم بيتعمل لوحده
-- ---------------------------------------------------------------------------
create or replace function public.trg_restaurant_store_code()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(new.approval,'approved') = 'approved' then
    perform public.assign_store_code(new.id);
  end if;
  return new;
end $$;

drop trigger if exists trg_restaurant_store_code on public.restaurants;
create trigger trg_restaurant_store_code
  after insert or update of approval on public.restaurants
  for each row execute function public.trg_restaurant_store_code();

-- ---------------------------------------------------------------------------
-- 3) المطاعم اللي مفتوحة قبل كده وملهاش رقم: نعملها رقم دلوقتي
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in
    select x.id from public.restaurants x
     where x.deleted_at is null
       and coalesce(x.approval,'approved') = 'approved'
       and not exists (select 1 from public.restaurant_settings s
                        where s.restaurant_id = x.id and nullif(btrim(s.store_code),'') is not null)
  loop
    perform public.assign_store_code(r.id);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 4) لوحة الإدارة: رقم المطعم يظهر جوه بيانات المطعم
-- ---------------------------------------------------------------------------
create or replace function public.admin_restaurants()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  perform public.admin_guard();
  select coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb) into v from (
    select jsonb_build_object(
      'id', r.id, 'name', r.name, 'kind', r.kind, 'area', r.area, 'city', r.city,
      'branch', r.branch, 'phone', r.phone, 'whatsapp', r.whatsapp,
      'approval', coalesce(r.approval,'approved'), 'is_open', coalesce(r.is_open,true),
      'bookings_on', coalesce(r.bookings_on, true),
      'store_code', (select s.store_code from public.restaurant_settings s where s.restaurant_id = r.id),
      'commission', coalesce(r.commission, 8), 'delivery_fee', r.delivery_fee, 'min_order', r.min_order,
      'created_at', r.created_at,
      'owner', (select s.name from public.staff s where s.restaurant_id = r.id and s.role = 'مالك مطعم' limit 1),
      'owner_phone', (select s.phone from public.staff s where s.restaurant_id = r.id and s.role = 'مالك مطعم' limit 1),
      'orders_total', (select count(*) from public.orders o where o.restaurant_id = r.id),
      'sales_total', (select coalesce(sum(o.total),0) from public.orders o where o.restaurant_id = r.id and coalesce(o.status,'') <> 'canceled'),
      'branches', (select count(*) from public.branches b where b.restaurant_id = r.id)
    ) x
    from public.restaurants r where r.deleted_at is null
  ) t;
  return v;
end $$;

grant execute on function public.admin_restaurants() to authenticated;

commit;

-- ملاحظة: صاحب المطعم مبقاش بيختار رقم المطعم في التسجيل.
-- الرقم بيتولّد لوحده وقت الموافقة، وإدارة المنصة بتشوفه وبتنسخه من لوحة المطاعم.
