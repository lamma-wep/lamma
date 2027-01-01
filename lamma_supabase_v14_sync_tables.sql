-- ============================================================================
-- لمّة — v14: إصلاح الطاولات اللي مش بتوصل للبرنامج
-- المشكلة: في دالة المزامنة كان الاسم المختصر للجدول هو x، وجدول الطاولات نفسه
-- فيه عمود اسمه x (مكان الطاولة على الرسمة). فالدالة كانت بترجّع مكان الطاولة
-- بدل بيانات الطاولة، والنتيجة إن الطاولات كانت بتوصل فاضية للبرنامج — عند صاحب
-- المطعم وعند العميل. اتغيّر الاسم المختصر، وبقت بترجّع الطاولات كاملة.
-- شغّله بعد v13. آمن لو اتشغّل أكتر من مرة.
-- ============================================================================
begin;

create or replace function public.sync_pull(p_since jsonb default '{}'::jsonb, p_tables text[] default null)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with since as (select coalesce(p_since, '{}'::jsonb) as s),
  want(t) as (
    select unnest(coalesce(p_tables, array[
      'restaurants','restaurant_settings','menu_categories','menu_items','hall_tables',
      'orders','order_items','bookings','waitlist','inventory_items','waste_entries',
      'staff','offers','reviews','riders','attendance'
    ]))
  ),
  out as (
    select 'restaurants' as k, coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) as v from public.restaurants z, since where 'restaurants' in (select t from want) and z.updated_at > coalesce((since.s->>'restaurants')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'restaurant_settings', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.restaurant_settings z, since where 'restaurant_settings' in (select t from want) and z.updated_at > coalesce((since.s->>'restaurant_settings')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'menu_categories', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.menu_categories z, since where 'menu_categories' in (select t from want) and z.updated_at > coalesce((since.s->>'menu_categories')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'menu_items', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.menu_items z, since where 'menu_items' in (select t from want) and z.updated_at > coalesce((since.s->>'menu_items')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'hall_tables', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.hall_tables z, since where 'hall_tables' in (select t from want) and z.updated_at > coalesce((since.s->>'hall_tables')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'orders', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.orders z, since where 'orders' in (select t from want) and z.updated_at > coalesce((since.s->>'orders')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'order_items', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.order_items z, since where 'order_items' in (select t from want) and z.updated_at > coalesce((since.s->>'order_items')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'bookings', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.bookings z, since where 'bookings' in (select t from want) and z.updated_at > coalesce((since.s->>'bookings')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'waitlist', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.waitlist z, since where 'waitlist' in (select t from want) and z.updated_at > coalesce((since.s->>'waitlist')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'inventory_items', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.inventory_items z, since where 'inventory_items' in (select t from want) and z.updated_at > coalesce((since.s->>'inventory_items')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'waste_entries', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.waste_entries z, since where 'waste_entries' in (select t from want) and z.updated_at > coalesce((since.s->>'waste_entries')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'staff', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.staff z, since where 'staff' in (select t from want) and z.updated_at > coalesce((since.s->>'staff')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'offers', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.offers z, since where 'offers' in (select t from want) and z.updated_at > coalesce((since.s->>'offers')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'reviews', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.reviews z, since where 'reviews' in (select t from want) and z.updated_at > coalesce((since.s->>'reviews')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'riders', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.riders z, since where 'riders' in (select t from want) and z.updated_at > coalesce((since.s->>'riders')::timestamptz, 'epoch'::timestamptz)
    union all
    select 'attendance', coalesce(jsonb_agg(z order by z.updated_at), '[]'::jsonb) from public.attendance z, since where 'attendance' in (select t from want) and z.updated_at > coalesce((since.s->>'attendance')::timestamptz, 'epoch'::timestamptz)
  )
  select (select jsonb_object_agg(k, v) from out) || jsonb_build_object('server_time', now());
$$;

revoke all on function public.sync_pull(jsonb, text[]) from public;
grant execute on function public.sync_pull(jsonb, text[]) to anon, authenticated;

commit;
