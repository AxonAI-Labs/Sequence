create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name ~ '\S' and char_length(name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  text text not null check (text ~ '\S' and char_length(text) <= 500),
  is_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cover the ownership and foreign-key lookups in the order the app reads them.
create index lists_user_id_created_at_idx on public.lists (user_id, created_at);
create index items_list_id_created_at_idx on public.items (list_id, created_at);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger lists_set_updated_at
before update on public.lists
for each row execute function public.set_updated_at();

create trigger items_set_updated_at
before update on public.items
for each row execute function public.set_updated_at();

-- Only signed-in users reach the tables at all; RLS then limits them to their own rows.
revoke all on public.lists, public.items from anon, authenticated;
grant select, insert, update, delete on public.lists, public.items to authenticated;

alter table public.lists enable row level security;
alter table public.items enable row level security;

create policy "Users can read their own lists"
on public.lists for select to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their own lists"
on public.lists for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update their own lists"
on public.lists for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users can delete their own lists"
on public.lists for delete to authenticated
using (user_id = (select auth.uid()));

create policy "Users can read items in their own lists"
on public.items for select to authenticated
using (exists (
  select 1 from public.lists
  where lists.id = items.list_id and lists.user_id = (select auth.uid())
));

create policy "Users can create items in their own lists"
on public.items for insert to authenticated
with check (exists (
  select 1 from public.lists
  where lists.id = items.list_id and lists.user_id = (select auth.uid())
));

create policy "Users can update items in their own lists"
on public.items for update to authenticated
using (exists (
  select 1 from public.lists
  where lists.id = items.list_id and lists.user_id = (select auth.uid())
))
with check (exists (
  select 1 from public.lists
  where lists.id = items.list_id and lists.user_id = (select auth.uid())
));

create policy "Users can delete items in their own lists"
on public.items for delete to authenticated
using (exists (
  select 1 from public.lists
  where lists.id = items.list_id and lists.user_id = (select auth.uid())
));
