alter table public.items
add column description text not null default '' check (char_length(description) <= 2000);
