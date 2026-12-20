-- =============================================================================
-- HW Chatbot - Phase 2
-- Websites and chatbots
-- =============================================================================

create table public.websites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  -- Normalized hostname only (no scheme, no path, lowercase).
  domain text not null check (
    domain = lower(domain)
    and domain ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$'
    and char_length(domain) <= 253
  ),
  -- Extra origins allowed to embed the widget (e.g. www vs apex).
  allowed_domains text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'suspended', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, domain),
  -- Composite key target so children can guarantee same-tenant references.
  unique (id, organization_id)
);

create index websites_organization_id_idx on public.websites (organization_id);

create trigger websites_set_updated_at
  before update on public.websites
  for each row execute function public.set_updated_at();

create table public.chatbots (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  website_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  -- Public identifier embedded in customer pages. NOT an authentication secret.
  public_widget_id text not null unique check (public_widget_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  status text not null default 'active' check (status in ('active', 'disabled', 'archived')),
  avatar_url text,
  primary_color text not null default '#6d5efc' check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  secondary_color text not null default '#22d3ee' check (secondary_color ~ '^#[0-9a-fA-F]{6}$'),
  welcome_message text not null default 'Hi! How can I help you today?'
    check (char_length(welcome_message) <= 1000),
  placeholder_text text not null default 'Type your message...'
    check (char_length(placeholder_text) <= 200),
  default_locale text not null default 'en' check (default_locale in ('en', 'ar')),
  personality text check (personality is null or char_length(personality) <= 2000),
  system_instructions text check (system_instructions is null or char_length(system_instructions) <= 8000),
  fallback_message text check (fallback_message is null or char_length(fallback_message) <= 1000),
  widget_position text not null default 'bottom-right'
    check (widget_position in ('bottom-right', 'bottom-left')),
  suggested_questions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(suggested_questions) = 'array'),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  -- A chatbot can only belong to a website owned by the same organization.
  foreign key (website_id, organization_id)
    references public.websites (id, organization_id) on delete cascade
);

create index chatbots_organization_id_idx on public.chatbots (organization_id);
create index chatbots_website_id_idx on public.chatbots (website_id);

create trigger chatbots_set_updated_at
  before update on public.chatbots
  for each row execute function public.set_updated_at();
