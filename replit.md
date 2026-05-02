# BharatSplit

## Overview

BharatSplit is a mobile-first bill-splitting app for the Indian market. Built with Expo (React Native) for the frontend and Supabase for auth + database. Users can create groups, add expenses, split bills, and settle up via UPI.

## Stack

- **Monorepo**: pnpm workspaces
- **Mobile app**: Expo (React Native) — `artifacts/bharatsplit`
- **Backend API**: Express + TypeScript — `artifacts/api-server`
- **Auth**: Supabase Auth (Google OAuth + Phone OTP)
- **Database**: Supabase (PostgreSQL)
- **State**: React Context + AsyncStorage
- **UI**: Custom dark theme, Inter font, Framer-style animations
- **Navigation**: Expo Router (file-based)

## Key Features

- Groups with emoji, type (trip/flat/office/event), cover color, optional budget
- Expense tracking with equal/exact/percentage split types
- Debt simplification algorithm (greedy, minimizes total transactions)
- UPI deep-link settlement (GPay, PhonePe, Paytm, BHIM)
- Friend social graph with requests/acceptance
- Trust score system per user profile
- Full onboarding: profile setup, UPI config, app selection

## Supabase Setup

Required tables in Supabase (run in SQL editor):

```sql
-- Profiles
create table profiles (
  id uuid references auth.users primary key,
  display_name text not null,
  username text unique not null,
  upi_id text,
  upi_apps text[] default '{}',
  avatar_url text,
  trust_score int default 50,
  preferred_language text default 'en',
  created_at timestamptz default now()
);

-- Groups
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text default '📋',
  type text default 'other',
  members uuid[] not null,
  admin_uid uuid not null,
  budget numeric,
  currency text default 'INR',
  total_spent numeric default 0,
  is_archived boolean default false,
  cover_color text default '#6366F1',
  created_at timestamptz default now()
);

-- Expenses
create table expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references groups(id) on delete cascade,
  title text not null,
  amount numeric not null,
  category text default 'miscellaneous',
  paid_by uuid not null,
  split_type text default 'equal',
  splits jsonb not null default '{}',
  receipt_url text,
  note text,
  is_settled boolean default false,
  created_by uuid not null,
  created_at timestamptz default now()
);

-- Settlements
create table settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references groups(id) on delete cascade,
  from_uid uuid not null,
  to_uid uuid not null,
  amount numeric not null,
  upi_ref text,
  confirmed_by_creditor boolean default false,
  created_at timestamptz default now()
);

-- Friendships
create table friendships (
  id text primary key,
  uids uuid[] not null,
  status text default 'pending',
  initiator_uid uuid not null,
  created_at timestamptz default now()
);
```

Enable Row Level Security (RLS) and add policies as needed.

## Secrets Required

- `EXPO_PUBLIC_SUPABASE_URL` — Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/public key

## Key Commands

- `pnpm run typecheck` — full typecheck
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks

## Architecture Notes

- All auth routing is handled in `app/_layout.tsx` via `useAuth()`
- Group and expense data flows through `GroupsContext`
- Colors defined in `constants/colors.ts`, accessed via `useColors()` hook
- Supabase client is in `lib/supabase.ts`
- Type definitions in `types/index.ts`
- UPI deep-link generation in `lib/formatters.ts`
