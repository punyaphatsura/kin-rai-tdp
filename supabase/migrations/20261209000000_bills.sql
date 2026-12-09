-- Shared bills for the bill splitter. Only the server (secret key) touches this table:
-- RLS is on with no policies, so the browser's publishable key can read or write nothing here.
create table if not exists public.bills (
  id text primary key check (id ~ '^[A-Za-z0-9]{10}$'),
  key_hash text not null,                 -- sha256 of the payer's edit key; the key itself is never stored
  bill jsonb not null,                    -- the payer's full editor state
  shared jsonb not null,                  -- what friends see
  paid text[] not null default '{}',      -- person ids marked paid
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.bills enable row level security;

-- Tick or untick one person atomically, only if that person is on the bill. Returns the new list.
create or replace function public.set_paid(p_id text, p_person text, p_paid boolean)
returns text[]
language sql
set search_path = ''
as $$
  update public.bills
     set paid = case
                  when p_paid then (case when p_person = any(paid) then paid else array_append(paid, p_person) end)
                  else array_remove(paid, p_person)
                end
   where id = p_id
     and exists (select 1 from jsonb_array_elements(shared -> 'people') as p where p ->> 'id' = p_person)
  returning paid;
$$;
revoke execute on function public.set_paid(text, text, boolean) from public, anon, authenticated;
grant execute on function public.set_paid(text, text, boolean) to service_role;
