create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('alimentacao', 'atividade', 'evolucao', 'habitos')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists health_records_user_category_created_idx
  on public.health_records (user_id, category, created_at desc);

alter table public.health_records enable row level security;

drop policy if exists "Users can read their own health records" on public.health_records;
create policy "Users can read their own health records"
  on public.health_records for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own health records" on public.health_records;
create policy "Users can insert their own health records"
  on public.health_records for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own health records" on public.health_records;
create policy "Users can update their own health records"
  on public.health_records for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own health records" on public.health_records;
create policy "Users can delete their own health records"
  on public.health_records for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.health_records to authenticated;
