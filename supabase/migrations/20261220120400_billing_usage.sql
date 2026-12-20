-- =============================================================================
-- HW Chatbot - Phase 2
-- Subscription plans, subscriptions, usage metering and API keys
-- =============================================================================

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_-]+$'),
  name text not null,
  description text,
  price_monthly_cents integer not null default 0 check (price_monthly_cents >= 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  -- NULL means unlimited. Limits live here, never hardcoded in app components.
  max_websites integer check (max_websites is null or max_websites >= 0),
  max_chatbots integer check (max_chatbots is null or max_chatbots >= 0),
  monthly_messages integer check (monthly_messages is null or monthly_messages >= 0),
  monthly_ai_tokens bigint check (monthly_ai_tokens is null or monthly_ai_tokens >= 0),
  max_storage_bytes bigint check (max_storage_bytes is null or max_storage_bytes >= 0),
  max_team_members integer check (max_team_members is null or max_team_members >= 0),
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscription_plans_set_updated_at
  before update on public.subscription_plans
  for each row execute function public.set_updated_at();

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id) on delete restrict,
  status text not null default 'active'
    check (status in ('trialing', 'active', 'past_due', 'canceled', 'suspended')),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  -- Reserved for a future payment gateway. No provider is configured yet.
  external_customer_id text,
  external_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_plan_id_idx on public.subscriptions (plan_id);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Every new organization starts on the default (lowest sort_order) plan.
create or replace function public.assign_default_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.subscriptions (organization_id, plan_id)
  select new.id, p.id
  from public.subscription_plans p
  where p.is_active
  order by p.sort_order asc
  limit 1
  on conflict (organization_id) do nothing;
  return new;
end;
$$;

create trigger organizations_assign_default_plan
  after insert on public.organizations
  for each row execute function public.assign_default_plan();

create table public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- Historical usage survives chatbot/conversation deletion.
  chatbot_id uuid references public.chatbots (id) on delete set null,
  conversation_id uuid references public.conversations (id) on delete set null,
  kind text not null check (kind in ('message', 'embedding', 'ingestion', 'storage')),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  embedding_tokens integer not null default 0 check (embedding_tokens >= 0),
  estimated_cost_usd numeric(12, 6) not null default 0 check (estimated_cost_usd >= 0),
  model text,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create index usage_logs_organization_occurred_idx
  on public.usage_logs (organization_id, occurred_at desc);
create index usage_logs_chatbot_occurred_idx
  on public.usage_logs (chatbot_id, occurred_at desc);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  -- Display prefix only (e.g. "hw_live_ab12"). The full key is shown once.
  key_prefix text not null,
  -- SHA-256 hash of the key. Plaintext keys are never stored.
  key_hash text not null unique,
  scopes text[] not null default '{}',
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index api_keys_organization_id_idx on public.api_keys (organization_id);
