create table public.finova_budgets (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  budget jsonb not null check (jsonb_typeof(budget) = 'object' and octet_length(budget::text) <= 4000000)
);
alter table public.finova_budgets enable row level security;
revoke all on public.finova_budgets from public, anon, authenticated;
grant select, insert, update (budget, revision) on public.finova_budgets to authenticated;
create policy own_budget on public.finova_budgets for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
