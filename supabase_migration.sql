-- ==========================================================================
-- CENTRALIS: Academic Period Tracking & Notification Fix
-- Run this ENTIRE script in the Supabase SQL Editor (one shot)
-- ==========================================================================

-- ══════════════════════════════════════════════════════════════
-- 1. CREATE academic_periods TABLE
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS academic_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year TEXT NOT NULL,              -- e.g. "2026-2027"
  semester TEXT NOT NULL,                   -- e.g. "1st Semester"
  is_active BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'Active',    -- "Active" or "Completed"
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent multiple active periods (safety constraint)
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_period
  ON academic_periods (is_active) WHERE is_active = true;

-- ══════════════════════════════════════════════════════════════
-- 2. ALTER requirements — add FK to academic_periods
-- ══════════════════════════════════════════════════════════════
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'requirements' AND column_name = 'academic_period_id'
  ) THEN
    ALTER TABLE requirements
      ADD COLUMN academic_period_id UUID REFERENCES academic_periods(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ══════════════════════════════════════════════════════════════
-- 3. ALTER checklists — add FK (if the table exists)
-- ══════════════════════════════════════════════════════════════
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'checklists'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'checklists' AND column_name = 'academic_period_id'
    ) THEN
      ALTER TABLE checklists
        ADD COLUMN academic_period_id UUID REFERENCES academic_periods(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

-- ══════════════════════════════════════════════════════════════
-- 4. CREATE notifications TABLE
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  requirement_id INT,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(user_id, is_read);

-- ══════════════════════════════════════════════════════════════
-- 5. TRIGGER FUNCTION: Auto-insert notifications on new requirement
-- ══════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION notify_on_new_requirement()
RETURNS TRIGGER AS $$
DECLARE
  faculty_record RECORD;
  category_label TEXT;
  notif_type TEXT;
  notif_title TEXT;
  notif_message TEXT;
BEGIN
  category_label := REPLACE(COALESCE(NEW.category, ''), '_', ' ');

  IF NEW.due_date IS NOT NULL THEN
    notif_type := 'warning';
    notif_title := '📋 New Requirement Added';
    notif_message := 'A new requirement "' || NEW.requirement_name || '" has been added under ' || category_label ||
                     ' with a deadline on ' || to_char(NEW.due_date, 'Mon DD, YYYY HH12:MI AM') ||
                     '. Please submit before the due date.';
  ELSE
    notif_type := 'info';
    notif_title := '📋 New Requirement Added';
    notif_message := 'A new requirement "' || NEW.requirement_name || '" has been added under ' || category_label ||
                     '. Please check your requirements page.';
  END IF;

  FOR faculty_record IN
    SELECT id, role FROM profiles
    WHERE role IN ('instructor', 'lead_instructor')
      AND status = 'active'
  LOOP
    IF NEW.assigned_roles IS NOT NULL AND array_length(NEW.assigned_roles, 1) > 0 THEN
      IF NOT (faculty_record.role = ANY(NEW.assigned_roles)) THEN
        IF NEW.assigned_users IS NULL OR NOT (faculty_record.id::text = ANY(NEW.assigned_users::text[])) THEN
          CONTINUE;
        END IF;
      END IF;
    END IF;

    INSERT INTO notifications (user_id, title, message, type, requirement_id, category)
    VALUES (faculty_record.id, notif_title, notif_message, notif_type, NEW.requirement_id, NEW.category);
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ══════════════════════════════════════════════════════════════
-- 6. CREATE TRIGGER on requirements table
-- ══════════════════════════════════════════════════════════════
DROP TRIGGER IF EXISTS trg_notify_new_requirement ON requirements;

CREATE TRIGGER trg_notify_new_requirement
  AFTER INSERT ON requirements
  FOR EACH ROW
  EXECUTE FUNCTION notify_on_new_requirement();

-- ══════════════════════════════════════════════════════════════
-- 7. ROW LEVEL SECURITY (RLS)
-- ══════════════════════════════════════════════════════════════
ALTER TABLE academic_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view academic_periods"
  ON academic_periods FOR SELECT USING (true);

CREATE POLICY "Service role can manage academic_periods"
  ON academic_periods FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert notifications"
  ON notifications FOR INSERT WITH CHECK (true);

-- ══════════════════════════════════════════════════════════════
-- 8. ENABLE REALTIME (notifications table)
-- ══════════════════════════════════════════════════════════════
-- NOTE: You MUST also enable Realtime in the Supabase Dashboard:
--   1. Go to Database → Replication
--   2. Find the "notifications" table
--   3. Toggle it ON
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- DONE!
