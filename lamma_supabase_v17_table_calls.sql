-- ============================================================================
-- لمّة — v17: نداء الويتر وطلب الحساب من الترابيزة
-- العميل بيفتح QR الترابيزة، وعنده ٣ حاجات بس: نادي الويتر، الحساب، مشيت.
-- شغّله بعد v16. آمن لو اتشغّل أكتر من مرة.
-- ============================================================================
begin;

create table if not exists public.table_calls (
  id            bigserial primary key,
  restaurant_id text not null references public.restaurants(id) on delete cascade,
  table_no      int not null,
  kind          text not null check (kind in ('waiter','bill','left')),
  status        text not null default 'new' check (status in ('new','answered')),
  created_at    timestamptz not null default now(),
  answered_at   timestamptz,
  answered_by   uuid
);

create index if not exists table_calls_open_idx
  on public.table_calls (restaurant_id, status, created_at desc);

alter table public.table_calls enable row level security;

-- العميل بينادي بس (مش بيقرا نداءات حد تاني)
drop policy if exists table_calls_insert on public.table_calls;
create policy table_calls_insert on public.table_calls for insert
  with check (
    kind in ('waiter','bill','left')
    and exists (select 1 from public.restaurants r
                 where r.id = table_calls.restaurant_id
                   and coalesce(r.approval,'approved') = 'approved'
                   and r.deleted_at is null)
  );

-- المطعم بيشوف نداءات مطعمه وبيقفلها
drop policy if exists table_calls_staff_read on public.table_calls;
create policy table_calls_staff_read on public.table_calls for select
  using (public.is_staff_of(restaurant_id));

drop policy if exists table_calls_staff_update on public.table_calls;
create policy table_calls_staff_update on public.table_calls for update
  using (public.is_staff_of(restaurant_id)) with check (public.is_staff_of(restaurant_id));

grant insert on public.table_calls to anon, authenticated;
grant select, update on public.table_calls to authenticated;

-- ---------------------------------------------------------------------------
-- العميل بيمشي: الترابيزة بترجع فاضية على طول
-- (من غير ما يفتح باقي بيانات الطاولة)
-- ---------------------------------------------------------------------------
create or replace function public.table_free(p_restaurant text, p_table int)
returns boolean
language plpgsql security definer set search_path = public, extensions
as $$
begin
  if p_restaurant is null or p_table is null then return false; end if;
  update public.hall_tables
     set status = 'free', order_code = null, since = null
   where restaurant_id = p_restaurant and no = p_table;
  -- ونداءات الترابيزة اللي مفتوحة بتتقفل
  update public.table_calls
     set status = 'answered', answered_at = now()
   where restaurant_id = p_restaurant and table_no = p_table and status = 'new';
  -- والمطعم بياخد تنبيه إن الترابيزة فضيت
  insert into public.table_calls (restaurant_id, table_no, kind)
  values (p_restaurant, p_table, 'left');
  return true;
end $$;

revoke all on function public.table_free(text, int) from public;
grant execute on function public.table_free(text, int) to anon, authenticated;

commit;

-- ملاحظة: النداء بيظهر في لوحة المطعم كتنبيه بالترابيزة، والموظف بيقفله لما يرد.
-- و«مشيت» بترجّع الترابيزة فاضية فورًا.
