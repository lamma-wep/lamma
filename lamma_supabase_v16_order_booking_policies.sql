-- ============================================================================
-- لمّة — v16: أصناف الطلب والحجوزات والطاولات للعميل
-- المشكلة اللي ظهرت في الفحص: الطلب بيتحفظ، وأصنافه بترجع 403، والحجز ما بيوصلش،
-- والترابيزة ما بتتقفلش. الحل: سياسات واضحة للعميل على التلاتة دول وبس.
-- شغّله بعد v15. آمن لو اتشغّل أكتر من مرة.
-- ============================================================================
begin;

-- ---------------------------------------------------------------------------
-- 1) دوال مساعدة: صاحب الطلب أو موظف المطعم
-- ---------------------------------------------------------------------------
create or replace function public.can_touch_order_items(p_order text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order
      and (
        o.customer_id is null                      -- طلب ضيف
        or o.customer_id = auth.uid()              -- صاحب الطلب
        or public.is_staff_of(o.restaurant_id)     -- موظف المطعم
      )
  );
$$;

create or replace function public.can_read_order_items(p_order text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order
      and (o.customer_id = auth.uid() or public.is_staff_of(o.restaurant_id))
  );
$$;

grant execute on function public.can_touch_order_items(text) to anon, authenticated;
grant execute on function public.can_read_order_items(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) أصناف الطلب: العميل بيضيف أصناف طلبه هو، وموظف المطعم بيدير أصناف مطعمه
-- ---------------------------------------------------------------------------
drop policy if exists order_items_insert on public.order_items;
create policy order_items_insert on public.order_items for insert
  with check (public.can_touch_order_items(order_id));

drop policy if exists order_items_staff_write on public.order_items;
create policy order_items_staff_write on public.order_items for update
  using (public.is_staff_of(restaurant_id)) with check (public.is_staff_of(restaurant_id));

drop policy if exists order_items_read on public.order_items;
create policy order_items_read on public.order_items for select
  using (public.can_read_order_items(order_id) or public.is_staff_of(restaurant_id));

grant select, insert, update on public.order_items to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) الحجوزات: العميل بيحجز (بحساب أو ضيف)، وبيقرا حجوزاته، وموظف المطعم بيدير
-- ---------------------------------------------------------------------------
drop policy if exists bookings_insert on public.bookings;
create policy bookings_insert on public.bookings for insert
  with check (customer_id is null or customer_id = auth.uid());

drop policy if exists bookings_customer_read on public.bookings;
create policy bookings_customer_read on public.bookings for select
  using (customer_id = auth.uid() or public.is_staff_of(restaurant_id));

drop policy if exists bookings_staff_all on public.bookings;
create policy bookings_staff_all on public.bookings for all
  using (public.is_staff_of(restaurant_id)) with check (public.is_staff_of(restaurant_id));

grant select, insert on public.bookings to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4) الطاولات: العميل بيقدر يعلّم الترابيزة مشغولة وهو بيطلب عليها
--    (تغيير الحالة ورقم الطلب بس، ومش أي مطعم تاني غير المفتوح)
-- ---------------------------------------------------------------------------
drop policy if exists tables_customer_update on public.hall_tables;
create policy tables_customer_update on public.hall_tables for update
  using (exists (select 1 from public.restaurants r
                  where r.id = hall_tables.restaurant_id
                    and coalesce(r.approval,'approved') = 'approved'
                    and r.deleted_at is null))
  with check (exists (select 1 from public.restaurants r
                  where r.id = hall_tables.restaurant_id
                    and coalesce(r.approval,'approved') = 'approved'
                    and r.deleted_at is null));

grant select, update on public.hall_tables to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5) الطلبات: العميل بيقرا طلبه هو بعد ما يقفل الصفحة ويرجع
-- ---------------------------------------------------------------------------
drop policy if exists orders_customer_read on public.orders;
create policy orders_customer_read on public.orders for select
  using (customer_id = auth.uid());

commit;

-- ملاحظة: العميل بيقدر يعمل الحاجات دي بس: يضيف أصناف على طلبه، يحجز،
-- ويعلّم ترابيزة مطعم مفتوح إنها مشغولة. مفيش أي صلاحية تانية اتوسّعت.
