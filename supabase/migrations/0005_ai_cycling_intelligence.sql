-- Avorria Migration 0005: AI Cycling Intelligence, Recommendations, Usage & Cycling Profiles
-- Additive, non-destructive extension of 0001–0004. Do not apply remotely without approval.

-- 1. Customer Cycling Profiles (Optional, User-Controlled Personalisation)
create table if not exists public.customer_cycling_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  primary_discipline text,
  riding_frequency text,
  typical_terrain text,
  rider_weight_kg numeric(5,1),
  performance_priorities text,
  preferred_riding_style text,
  experience_level text,
  preferred_maintenance_approach text,
  ai_personalisation_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.customer_cycling_profiles enable row level security;

create policy "Users can manage own cycling profile"
  on public.customer_cycling_profiles for all
  using (auth.uid() = user_id);

-- 2. AI Conversations & Messages (Customer-Isolated)
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  bicycle_id uuid references public.bicycles(id) on delete set null,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_conversations enable row level security;

create policy "Users can manage own AI conversations"
  on public.ai_conversations for all
  using (auth.uid() = user_id);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  assistant_type text not null,
  content text not null,
  provenance_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.ai_messages enable row level security;

create policy "Users can view own AI messages"
  on public.ai_messages for select
  using (auth.uid() = user_id);

-- 3. Structured AI Recommendations (Separate from Technician Service Records)
create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  bicycle_id uuid references public.bicycles(id) on delete cascade,
  category text not null,
  description text not null,
  supporting_evidence jsonb not null default '[]'::jsonb,
  source_provenance text not null,
  confidence text not null check (confidence in ('verified_record', 'high', 'medium', 'estimate_only')),
  priority text not null check (priority in ('informational', 'recommended', 'attention_required', 'safety_critical')),
  status text not null default 'active' check (status in ('active', 'acknowledged', 'dismissed', 'completed', 'expired')),
  recommended_service_slug text,
  review_by_date date,
  created_at timestamptz not null default now()
);

alter table public.ai_recommendations enable row level security;

create policy "Users can manage own AI recommendations"
  on public.ai_recommendations for all
  using (auth.uid() = user_id);

-- 4. Atomic AI Usage Transactions Ledger
create table if not exists public.ai_usage_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  billing_period text not null, -- YYYY-MM
  assistant_type text not null,
  membership_tier text not null,
  estimated_cost_pence integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_user_period
  on public.ai_usage_transactions (user_id, billing_period);

alter table public.ai_usage_transactions enable row level security;

create policy "Users can view own AI usage"
  on public.ai_usage_transactions for select
  using (auth.uid() = user_id);
