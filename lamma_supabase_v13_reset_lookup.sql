-- ============================================================================
-- لمّة — v13: لينك الاسترجاع بيلاقي أي حساب، والرسالة بتقول الحقيقة
-- شغّله بعد v12. آمن لو اتشغّل أكتر من مرة.
-- ============================================================================
begin;

-- ---------------------------------------------------------------------------
-- 1) نفس الرقم بيتكتب بأشكال مختلفة: 01000000002 / 1000000002 / 201000000002.
--    الدالة دي بتوحّدهم كلهم لصيغة واحدة.
-- ---------------------------------------------------------------------------
create or replace function public.norm_phone(p text)
returns text language plpgsql immutable as $$
declare d text;
begin
  d := regexp_replace(coalesce(p,''), '[^0-9]', '', 'g');
  if d = '' then return ''; end if;
  if left(d, 2) = '00' then d := substr(d, 3); end if;
  if left(d, 1) = '0' then d := '20' || substr(d, 2);
  elsif length(d) = 10 and left(d, 1) = '1' then d := '20' || d;
  end if;
  return d;
end $$;

grant execute on function public.norm_phone(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) البحث عن العميل: بيشوف حسابات الموبايل، وحسابات جوجل/فيسبوك اللي
--    مسجّل عليها رقم، ويقول بوضوح إيه اللي لقاه.
-- ---------------------------------------------------------------------------
create or replace function public.admin_create_reset_link(p_phone text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_raw    text;
  v_phone  text;
  v_tail   text;
  v_uid    uuid;
  v_email  text;
  v_kind   text := 'phone';
  v_name   text;
  v_token  text;
  v_exp    timestamptz;
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'الشاشة دي لإدارة المنصة بس' using errcode = '42501';
  end if;

  v_raw   := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_phone := public.norm_phone(p_phone);
  if length(v_raw) < 8 then
    raise exception 'اكتب رقم موبايل صح';
  end if;
  v_tail := right(v_phone, 10);

  -- (أ) حساب موبايل مسجّل بالرقم ده
  select pa.auth_uid into v_uid
    from public.phone_accounts pa
   where pa.deleted_at is null
     and (pa.phone = v_phone or right(regexp_replace(pa.phone,'[^0-9]','','g'), 10) = v_tail)
   limit 1;

  -- (ب) حساب دخول بالإيميل اللي بيتولّد من الرقم
  if v_uid is null then
    select u.id into v_uid
      from auth.users u
     where lower(u.email) = lower(v_phone) || '@phone.lamma.app'
     limit 1;
  end if;

  -- (ج) عميل مسجّل عليه الرقم (بما فيهم حسابات جوجل/فيسبوك)
  if v_uid is null then
    select c.id, c.name into v_uid, v_name
      from public.customers c
     where right(regexp_replace(coalesce(c.phone,''),'[^0-9]','','g'), 10) = v_tail
     limit 1;
  end if;

  if v_uid is null then
    raise exception 'مفيش حساب بالرقم ده';
  end if;

  -- الحساب ده بيدخل بإيه؟
  select u.email into v_email from auth.users u where u.id = v_uid;
  if v_email is null then
    -- رقم متسجل كعميل بس، من غير حساب دخول: مفيش كلمة سر تتغير
    raise exception 'الرقم ده متسجل كعميل بس ومفيش له حساب دخول، فمفيش كلمة سر تتغير';
  end if;
  if v_email not like '%@phone.lamma.app' then
    v_kind := 'social';   -- بيدخل بجوجل/فيسبوك: اللينك بيديله كلمة سر كمان
  end if;

  if v_name is null then
    select c.name into v_name from public.customers c where c.id = v_uid;
  end if;
  if v_name is null then
    select s.name into v_name from public.staff s where s.auth_uid = v_uid limit 1;
  end if;

  insert into public.customers (id) values (v_uid) on conflict (id) do nothing;

  v_token := encode(gen_random_bytes(32), 'hex');
  v_exp   := now() + interval '24 hours';

  insert into public.customer_reset_links (customer_id, token_hash, expires_at, created_by)
  values (v_uid, encode(digest(v_token, 'sha256'), 'hex'), v_exp, auth.uid());

  return jsonb_build_object('token', v_token, 'expires_at', v_exp, 'kind', v_kind, 'name', v_name);
end $$;

revoke all on function public.admin_create_reset_link(text) from public, anon;
grant execute on function public.admin_create_reset_link(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3) بحث العملاء: بيلاقي الرقم مهما اتكتب بصيغة مختلفة
-- ---------------------------------------------------------------------------
create or replace function public.admin_customers(p_search text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb; q text; qd text; qt text;
begin
  perform public.admin_guard();
  q  := nullif(btrim(coalesce(p_search,'')), '');
  qd := regexp_replace(coalesce(p_search,''), '[^0-9]', '', 'g');
  qt := right(public.norm_phone(qd), 10);
  select coalesce(jsonb_agg(x order by x->>'created_at' desc), '[]'::jsonb) into v from (
    select jsonb_build_object(
      'id', c.id, 'name', c.name, 'phone', c.phone, 'governorate', c.governorate,
      'address', c.address, 'points', coalesce(c.points,0), 'created_at', c.created_at,
      'orders', (select count(*) from public.orders o where o.customer_id = c.id),
      'orders_total', coalesce((select sum(o.total) from public.orders o where o.customer_id = c.id), 0)
    ) x
    from public.customers c
    where c.deleted_at is null
      and (q is null
           or (qd <> '' and right(regexp_replace(coalesce(c.phone,''),'[^0-9]','','g'), 10) = qt)
           or coalesce(c.name,'') ilike '%'||q||'%')
    order by c.created_at desc
    limit 100
  ) t;
  return v;
end $$;

revoke all on function public.admin_customers(text) from public, anon;
grant execute on function public.admin_customers(text) to authenticated;

commit;

-- ملاحظة: بعد الملف ده، لينك الاسترجاع بيلاقي:
--   1) حساب الموبايل العادي.
--   2) حساب جوجل/فيسبوك اللي مسجّل عليه رقم موبايل — واللينك بيديله كلمة سر يدخل بيها برقمه.
--   3) ولو الرقم متسجل كعميل بس من غير حساب دخول، بيقول كده بصراحة بدل "مفيش حساب".
