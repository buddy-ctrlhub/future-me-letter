-- Message Future Me - Database Schema
-- Supabase PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Capsules table
CREATE TABLE IF NOT EXISTS capsules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  status TEXT CHECK (status IN ('draft', 'scheduled', 'sent', 'delivered', 'failed')) DEFAULT 'scheduled',
  delivery_date TIMESTAMPTZ NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Europe/Berlin',
  is_public BOOLEAN DEFAULT FALSE,
  share_token TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  scheduled_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  lock_edit_at TIMESTAMPTZ NOT NULL,
  lock_delete_at TIMESTAMPTZ NOT NULL,
  lock_preview_at TIMESTAMPTZ NOT NULL,
  images JSONB DEFAULT '[]'::jsonb,
  audio_urls JSONB DEFAULT '[]'::jsonb
);

-- Enable RLS
ALTER TABLE capsules ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own capsules" ON capsules
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own capsules" ON capsules
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own capsules" ON capsules
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own capsules" ON capsules
  FOR DELETE USING (auth.uid() = user_id);

-- Profiles table (auto-created by trigger)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  preferred_language TEXT DEFAULT 'de',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Index for faster capsule queries
CREATE INDEX IF NOT EXISTS capsules_user_id_idx ON capsules(user_id);
CREATE INDEX IF NOT EXISTS capsules_status_idx ON capsules(status);
CREATE INDEX IF NOT EXISTS capsules_delivery_date_idx ON capsules(delivery_date);

-- Single-use magic-link tokens (see migrations/20261222000000_magic_token_single_use.sql)
CREATE TABLE IF NOT EXISTS magic_tokens (
  token_hash TEXT PRIMARY KEY,
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE magic_tokens ENABLE ROW LEVEL SECURITY;
