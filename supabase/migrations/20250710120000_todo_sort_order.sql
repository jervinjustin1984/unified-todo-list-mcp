alter table public.todos
  add column if not exists sort_order integer not null default 0;

-- Backfill active todos: preserve today's visual order (newest first),
-- using gaps of 1000 so future inserts can slot above without renumbering.
with ranked as (
  select id,
         row_number() over (
           partition by user_id
           order by created_at desc
         ) as rn
  from public.todos
  where archived_at is null
)
update public.todos t
set sort_order = ranked.rn * 1000
from ranked
where t.id = ranked.id;

create index if not exists todos_user_sort_order
  on public.todos (user_id, sort_order)
  where archived_at is null;
