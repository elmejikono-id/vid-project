-- Account groups: each group can own one or more platform accounts.
create table if not exists public.account_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists account_groups_user_idx
  on public.account_groups(user_id, created_at);

alter table public.account_groups enable row level security;

drop policy if exists "Users manage their account groups" on public.account_groups;
create policy "Users manage their account groups"
on public.account_groups for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop trigger if exists set_account_groups_updated_at on public.account_groups;
create trigger set_account_groups_updated_at before update on public.account_groups
for each row execute function public.set_updated_at();

alter table public.social_accounts
  add column if not exists account_group_id uuid references public.account_groups(id) on delete set null;

create index if not exists social_accounts_group_idx
  on public.social_accounts(account_group_id);

-- Content is no longer classified as VIDEO AI / VIDEO CLIPPERS.
alter table public.social_accounts drop column if exists channel_type;
alter table public.videos drop column if exists channel_type;
