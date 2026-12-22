-- A calendar date without a time, so it means the same day in every time zone.
alter table public.items add column due_on date;
