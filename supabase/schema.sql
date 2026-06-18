-- LoanSMS - Extra tables for the existing Supabase project
-- Run this in your Supabase SQL Editor

-- Leads
create table if not exists leads (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  phone text not null,
  loan_amount decimal(12,2),
  loan_type text default '',
  notes text default '',
  status text default 'new'
    check (status in ('new','sent','replied','interested','meeting','closed','not_interested')),
  created_at timestamp default now()
);

-- SMS Messages
create table if not exists sms_messages (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  lead_id uuid references leads(id) on delete cascade,
  content text not null,
  direction text default 'outgoing' check (direction in ('outgoing','incoming')),
  status text default 'draft' check (status in ('draft','sent','received')),
  ai_analysis text default '',
  created_at timestamp default now()
);

-- Enable RLS
alter table leads enable row level security;
alter table sms_messages enable row level security;

-- RLS policies for leads
create policy "Users can view own leads"
  on leads for select using (auth.uid() = user_id);

create policy "Users can create own leads"
  on leads for insert with check (auth.uid() = user_id);

create policy "Users can update own leads"
  on leads for update using (auth.uid() = user_id);

create policy "Users can delete own leads"
  on leads for delete using (auth.uid() = user_id);

-- RLS policies for sms_messages
create policy "Users can view own messages"
  on sms_messages for select using (auth.uid() = user_id);

create policy "Users can create own messages"
  on sms_messages for insert with check (auth.uid() = user_id);

create policy "Users can update own messages"
  on sms_messages for update using (auth.uid() = user_id);

create policy "Users can delete own messages"
  on sms_messages for delete using (auth.uid() = user_id);

-- Grant permissions
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
