-- ============================================================================
-- لمّة — v15: حساب صاحب المطعم وفروعه مش بيتشالوا من ناحية المطعم
-- صاحب المطعم (أو أي موظف عنده) يقدر يعدّل بيانات المطعم، لكن مش يقدر يمسح
-- المطعم ولا حسابه ولا فروعه. المسح من لوحة إدارة المنصة بس.
-- شغّله بعد v14. آمن لو اتشغّل أكتر من مرة.
-- ============================================================================
begin;

-- ---------------------------------------------------------------------------
-- 1) الموظفين: ناحية المطعم تعدّل وتضيف، لكن المسح ممنوع من السيرفر
-- ---------------------------------------------------------------------------
drop policy if exists staff_write on public.staff;

drop policy if exists staff_staff_insert on public.staff;
create policy staff_staff_insert on public.staff for insert
  with check (public.is_staff_of(restaurant_id));

drop policy if exists staff_staff_update on public.staff;
create policy staff_staff_update on public.staff for update
  using (public.is_staff_of(restaurant_id)) with check (public.is_staff_of(restaurant_id));

-- مفيش سياسة مسح لناحية المطعم خالص: أي محاولة مسح بترجع صفر صفوف،
-- وإدارة المنصة بتمسح من الدوال الخاصة بها (security definer) عادي.

create or replace function public.staff_guard_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- إدارة المنصة مسموح لها
  if auth.uid() is not null and public.is_platform_admin() then
    return old;
  end if;
  if old.role = 'مالك مطعم' then
    raise exception 'حساب صاحب المطعم مش بيتشال من ناحية المطعم';
  end if;
  if old.auth_uid is not null then
    raise exception 'الموظف اللي ليه حساب دخول مش بيتشال من ناحية المطعم';
  end if;
  return old;
end $$;

drop trigger if exists trg_staff_guard_delete on public.staff;
create trigger trg_staff_guard_delete
  before delete on public.staff
  for each row execute function public.staff_guard_delete();

-- ---------------------------------------------------------------------------
-- 2) المطعم نفسه: ناحية المطعم تعدّل بياناته، لكن مش تمسح المطعم
-- ---------------------------------------------------------------------------
drop policy if exists restaurants_staff_write on public.restaurants;

drop policy if exists restaurants_staff_update on public.restaurants;
create policy restaurants_staff_update on public.restaurants for update
  using (public.is_staff_of(id)) with check (public.is_staff_of(id));

create or replace function public.restaurant_guard_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and public.is_platform_admin() then
    return old;
  end if;
  raise exception 'مسح المطعم من لوحة إدارة المنصة بس';
end $$;

drop trigger if exists trg_restaurant_guard_delete on public.restaurants;
create trigger trg_restaurant_guard_delete
  before delete on public.restaurants
  for each row execute function public.restaurant_guard_delete();

-- ---------------------------------------------------------------------------
-- 3) الفروع: ناحية المطعم تعدّل بيانات الفرع، والمسح من لوحة المنصة بس
-- ---------------------------------------------------------------------------
drop policy if exists branches_staff_update on public.branches;
create policy branches_staff_update on public.branches for update
  using (public.is_staff_of(restaurant_id)) with check (public.is_staff_of(restaurant_id));

create or replace function public.branch_guard_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and public.is_platform_admin() then
    return old;
  end if;
  raise exception 'مسح الفرع من لوحة إدارة المنصة بس';
end $$;

drop trigger if exists trg_branch_guard_delete on public.branches;
create trigger trg_branch_guard_delete
  before delete on public.branches
  for each row execute function public.branch_guard_delete();

commit;

-- ملاحظة: لوحة إدارة المنصة بتشيل المطعم/الفرع/الموظف من دوالها الخاصة
-- (admin_restaurant_delete / admin_branch_delete / admin_staff_delete) ودي
-- بتشتغل بصلاحية صاحب الجداول، فالمنع هنا مش بيأثر عليها.
