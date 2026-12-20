-- HW Chatbot seed data.
-- Safe for local development. No credentials, no production customer data.
--
-- Plan limits and prices are commercial configuration managed by the platform
-- owner (admin dashboard / SQL). These are sensible launch defaults.

insert into public.subscription_plans (
  code, name, description, price_monthly_cents,
  max_websites, max_chatbots, monthly_messages, monthly_ai_tokens,
  max_storage_bytes, max_team_members, features, sort_order
)
values
  (
    'starter', 'Starter', 'For a single site getting started with AI support.', 0,
    1, 2, 1000, 500000,
    52428800, 2,
    '{"support": "email", "widget": true}'::jsonb, 1
  ),
  (
    'professional', 'Professional', 'For growing teams running several chatbots.', 4900,
    3, 10, 10000, 5000000,
    536870912, 10,
    '{"support": "priority_email", "widget": true, "analytics": true}'::jsonb, 2
  ),
  (
    'business', 'Business', 'For agencies and high-volume deployments.', 19900,
    10, 50, 50000, 25000000,
    5368709120, 50,
    '{"support": "priority", "widget": true, "analytics": true, "custom_domains": true}'::jsonb, 3
  )
on conflict (code) do nothing;

-- Platform administrators are intentionally NOT seeded.
-- Grant the role with the service role after a real user has registered:
--   insert into public.platform_admins (user_id) values ('<auth user uuid>');
