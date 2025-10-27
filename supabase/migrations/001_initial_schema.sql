-- AVM Emergency System - Initial Database Schema
-- This migration creates all necessary tables and policies

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'security', 'health', 'technical', 'staff', 'store')),
  department TEXT NOT NULL,
  store_name TEXT,
  permissions TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  phone TEXT,
  avatar TEXT,
  kvkk_consent BOOLEAN DEFAULT false,
  kvkk_consent_date TIMESTAMPTZ,
  requires_password_change BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON public.users(is_active);

-- =====================================================
-- INCIDENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('health', 'fire', 'security', 'technical', 'cleaning', 'other')),
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  reporter TEXT NOT NULL,
  reporter_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'acknowledged', 'responding', 'resolved')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  assigned_to TEXT,
  assigned_to_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  notes TEXT,
  images TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_incidents_type ON public.incidents(type);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_priority ON public.incidents(priority);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON public.incidents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_reporter_id ON public.incidents(reporter_id);

-- =====================================================
-- ANNOUNCEMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  author_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('normal', 'high', 'urgent')),
  is_active BOOLEAN DEFAULT true,
  read_by UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_announcements_is_active ON public.announcements(is_active);
CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON public.announcements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_priority ON public.announcements(priority);

-- =====================================================
-- REVENUES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.revenues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id TEXT NOT NULL,
  store_name TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly')),
  date DATE NOT NULL,
  week_number INTEGER,
  month INTEGER,
  year INTEGER NOT NULL,
  reporter TEXT NOT NULL,
  reporter_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, period, date, week_number, month, year)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_revenues_store_id ON public.revenues(store_id);
CREATE INDEX IF NOT EXISTS idx_revenues_period ON public.revenues(period);
CREATE INDEX IF NOT EXISTS idx_revenues_date ON public.revenues(date DESC);
CREATE INDEX IF NOT EXISTS idx_revenues_year_month ON public.revenues(year, month);

-- =====================================================
-- TARGETS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.targets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id TEXT NOT NULL,
  store_name TEXT NOT NULL,
  target_amount DECIMAL(12, 2) NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_by TEXT NOT NULL,
  created_by_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_targets_store_id ON public.targets(store_id);
CREATE INDEX IF NOT EXISTS idx_targets_period ON public.targets(period);
CREATE INDEX IF NOT EXISTS idx_targets_date_range ON public.targets(start_date, end_date);

-- =====================================================
-- ESCALATION RULES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.escalation_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_type TEXT NOT NULL CHECK (incident_type IN ('health', 'fire', 'security', 'technical', 'cleaning', 'other')),
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  delay_minutes INTEGER NOT NULL,
  escalate_to_role TEXT NOT NULL,
  escalate_to_department TEXT,
  notification_message TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_escalation_incident_type ON public.escalation_rules(incident_type);
CREATE INDEX IF NOT EXISTS idx_escalation_priority ON public.escalation_rules(priority);
CREATE INDEX IF NOT EXISTS idx_escalation_is_active ON public.escalation_rules(is_active);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalation_rules ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- USERS TABLE POLICIES
-- =====================================================

-- Everyone can read their own user data
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT
  USING (auth.uid() = id);

-- Admins and managers can view all users
CREATE POLICY "Admins and managers can view all users" ON public.users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- Users can update their own profile (limited fields)
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Only admins can insert new users
CREATE POLICY "Admins can insert users" ON public.users
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Only admins can delete users
CREATE POLICY "Admins can delete users" ON public.users
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- =====================================================
-- INCIDENTS TABLE POLICIES
-- =====================================================

-- All authenticated users can view incidents
CREATE POLICY "Authenticated users can view incidents" ON public.incidents
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- All authenticated users can create incidents
CREATE POLICY "Authenticated users can create incidents" ON public.incidents
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Managers and admins can update any incident
CREATE POLICY "Managers can update incidents" ON public.incidents
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- Managers and admins can delete incidents
CREATE POLICY "Managers can delete incidents" ON public.incidents
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- ANNOUNCEMENTS TABLE POLICIES
-- =====================================================

-- All authenticated users can view announcements
CREATE POLICY "Authenticated users can view announcements" ON public.announcements
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Managers and admins can create announcements
CREATE POLICY "Managers can create announcements" ON public.announcements
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- Managers and admins can update announcements
CREATE POLICY "Managers can update announcements" ON public.announcements
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- Managers and admins can delete announcements
CREATE POLICY "Managers can delete announcements" ON public.announcements
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- REVENUES TABLE POLICIES
-- =====================================================

-- Admins, managers, and store users can view revenues
CREATE POLICY "Revenue access users can view revenues" ON public.revenues
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND (role IN ('admin', 'manager', 'store') OR 'revenue_access' = ANY(permissions))
    )
  );

-- Admins, managers, and store users can create revenues
CREATE POLICY "Revenue access users can create revenues" ON public.revenues
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND (role IN ('admin', 'manager', 'store') OR 'revenue_access' = ANY(permissions))
    )
  );

-- Only managers and admins can update revenues
CREATE POLICY "Managers can update revenues" ON public.revenues
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- Only managers and admins can delete revenues
CREATE POLICY "Managers can delete revenues" ON public.revenues
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- TARGETS TABLE POLICIES
-- =====================================================

-- Revenue access users can view targets
CREATE POLICY "Revenue access users can view targets" ON public.targets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND (role IN ('admin', 'manager', 'store') OR 'revenue_access' = ANY(permissions))
    )
  );

-- Only managers and admins can create/update/delete targets
CREATE POLICY "Managers can manage targets" ON public.targets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- ESCALATION RULES TABLE POLICIES
-- =====================================================

-- All authenticated users can view escalation rules
CREATE POLICY "Authenticated users can view escalation rules" ON public.escalation_rules
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Only admins can manage escalation rules
CREATE POLICY "Admins can manage escalation rules" ON public.escalation_rules
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to all tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON public.incidents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_revenues_updated_at BEFORE UPDATE ON public.revenues
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_targets_updated_at BEFORE UPDATE ON public.targets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_escalation_rules_updated_at BEFORE UPDATE ON public.escalation_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- INITIAL DATA (Optional - for development)
-- =====================================================

-- You can add initial demo data here if needed
-- For production, users should be created through the authentication flow

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
