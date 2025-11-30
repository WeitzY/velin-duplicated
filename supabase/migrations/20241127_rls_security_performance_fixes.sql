-- ============================================================================
-- RLS Security & Performance Fixes Migration
-- Generated: 2024-11-27
-- 
-- This migration addresses:
-- 1. Function search_path security (Security Advisor warnings)
-- 2. RLS performance optimizations (wrap auth.uid() in SELECT)
-- 3. RLS policy security improvements
-- 4. Multiple permissive policies consolidation
-- ============================================================================

-- ============================================================================
-- PART 1: FIX FUNCTION SEARCH_PATH SECURITY
-- These functions were flagged by Security Advisor for missing search_path
-- ============================================================================

-- Fix vectors_are_equal function
CREATE OR REPLACE FUNCTION public.vectors_are_equal(v1 vector, v2 vector)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN v1::text = v2::text;
END;
$function$;

-- Fix mark_expired_invitations function
CREATE OR REPLACE FUNCTION public.mark_expired_invitations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.staff_invitations
  SET status = 'expired'
  WHERE status = 'pending'
    AND expires_at < now();
END;
$function$;

-- Fix forbid_owner_change function
CREATE OR REPLACE FUNCTION public.forbid_owner_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'owner_id is immutable (use transfer function)';
  END IF;
  RETURN NEW;
END;
$function$;

-- Fix get_user_departments function
CREATE OR REPLACE FUNCTION public.get_user_departments(_user uuid, _hotel uuid)
RETURNS text[]
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT s.department
  FROM public.hotel_staff s
  WHERE s.user_id = _user
    AND s.hotel_id = _hotel
  LIMIT 1;
$function$;

-- Fix can_view_all_departments function
CREATE OR REPLACE FUNCTION public.can_view_all_departments(_user uuid, _hotel uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.hotel_staff s
    WHERE s.user_id = _user
      AND s.hotel_id = _hotel
      AND (
        s.role IN ('admin', 'owner')
        OR (s.role = 'staff' AND 'front_desk' = ANY(s.department))
      )
  );
$function$;

-- ============================================================================
-- PART 2: RLS PERFORMANCE OPTIMIZATIONS
-- Wrap auth.uid() calls in (SELECT ...) to enable query plan caching
-- ============================================================================

-- ----------------------------------------------------------------------------
-- hotel_staff table policies
-- ----------------------------------------------------------------------------

-- Drop existing policies
DROP POLICY IF EXISTS "Staff can view all staff in their hotel" ON public.hotel_staff;
DROP POLICY IF EXISTS "Admins can insert staff" ON public.hotel_staff;
DROP POLICY IF EXISTS "Admins can update staff" ON public.hotel_staff;
DROP POLICY IF EXISTS "Admins can delete staff" ON public.hotel_staff;
DROP POLICY IF EXISTS "Users can update own non-privileged fields" ON public.hotel_staff;

-- Recreate with performance optimizations
CREATE POLICY "Staff can view all staff in their hotel" ON public.hotel_staff
AS PERMISSIVE FOR SELECT TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Admins can insert staff" ON public.hotel_staff
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (is_hotel_admin((SELECT auth.uid()), hotel_id));

CREATE POLICY "Admins can delete staff" ON public.hotel_staff
AS PERMISSIVE FOR DELETE TO authenticated
USING (
  is_hotel_admin((SELECT auth.uid()), hotel_id) 
  AND user_id <> (SELECT auth.uid()) 
  AND NOT ((role = 'owner'::text) AND is_last_owner(hotel_id))
);

-- Consolidated UPDATE policy (combines admin update + self-update)
-- This addresses the "Multiple Permissive Policies" warning
CREATE POLICY "Staff update policy" ON public.hotel_staff
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
  is_hotel_admin((SELECT auth.uid()), hotel_id) 
  OR (SELECT auth.uid()) = user_id
)
WITH CHECK (
  is_hotel_admin((SELECT auth.uid()), hotel_id) 
  OR (SELECT auth.uid()) = user_id
);

-- ----------------------------------------------------------------------------
-- hotels table policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Staff can read their hotel" ON public.hotels;
DROP POLICY IF EXISTS "Admins can update their hotel" ON public.hotels;

CREATE POLICY "Staff can read their hotel" ON public.hotels
AS PERMISSIVE FOR SELECT TO authenticated
USING (
  user_in_hotel((SELECT auth.uid()), id) 
  OR (SELECT auth.uid()) = owner_id
);

CREATE POLICY "Admins can update their hotel" ON public.hotels
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
  (SELECT auth.uid()) = owner_id 
  OR is_hotel_admin((SELECT auth.uid()), id)
)
WITH CHECK (
  (SELECT auth.uid()) = owner_id 
  OR is_hotel_admin((SELECT auth.uid()), id)
);

-- ----------------------------------------------------------------------------
-- items table policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Staff can view items" ON public.items;
DROP POLICY IF EXISTS "Staff can insert items" ON public.items;
DROP POLICY IF EXISTS "Staff can update items" ON public.items;
DROP POLICY IF EXISTS "Admins can delete items" ON public.items;

CREATE POLICY "Staff can view items" ON public.items
AS PERMISSIVE FOR SELECT TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Staff can insert items" ON public.items
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (user_in_hotel((SELECT auth.uid()), hotel_id));

-- Fixed: Added USING clause for proper security (was using (true) before)
CREATE POLICY "Staff can update items" ON public.items
AS PERMISSIVE FOR UPDATE TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id))
WITH CHECK (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Admins can delete items" ON public.items
AS PERMISSIVE FOR DELETE TO authenticated
USING (is_hotel_admin((SELECT auth.uid()), hotel_id));

-- ----------------------------------------------------------------------------
-- faq_info table policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Staff can view FAQ" ON public.faq_info;
DROP POLICY IF EXISTS "Staff can insert FAQ" ON public.faq_info;
DROP POLICY IF EXISTS "Staff can update FAQ" ON public.faq_info;
DROP POLICY IF EXISTS "Admins can delete FAQ" ON public.faq_info;

CREATE POLICY "Staff can view FAQ" ON public.faq_info
AS PERMISSIVE FOR SELECT TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Staff can insert FAQ" ON public.faq_info
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (user_in_hotel((SELECT auth.uid()), hotel_id));

-- Fixed: Added USING clause for proper security (was using (true) before)
CREATE POLICY "Staff can update FAQ" ON public.faq_info
AS PERMISSIVE FOR UPDATE TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id))
WITH CHECK (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Admins can delete FAQ" ON public.faq_info
AS PERMISSIVE FOR DELETE TO authenticated
USING (is_hotel_admin((SELECT auth.uid()), hotel_id));

-- ----------------------------------------------------------------------------
-- guest_messages table policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Staff can view messages for their hotel" ON public.guest_messages;
DROP POLICY IF EXISTS "Admins can delete guest messages" ON public.guest_messages;

CREATE POLICY "Staff can view messages for their hotel" ON public.guest_messages
AS PERMISSIVE FOR SELECT TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Admins can delete guest messages" ON public.guest_messages
AS PERMISSIVE FOR DELETE TO authenticated
USING (is_hotel_admin((SELECT auth.uid()), hotel_id));

-- ----------------------------------------------------------------------------
-- staff_notes table policies
-- Note: Original policies had "to -" which is invalid, fixing to "to authenticated"
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Staff can view notes for their hotel" ON public.staff_notes;
DROP POLICY IF EXISTS "Staff can insert notes for their hotel" ON public.staff_notes;
DROP POLICY IF EXISTS "Staff can update notes for their hotel" ON public.staff_notes;
DROP POLICY IF EXISTS "Admins can delete notes for their hotel" ON public.staff_notes;

CREATE POLICY "Staff can view notes for their hotel" ON public.staff_notes
AS PERMISSIVE FOR SELECT TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Staff can insert notes for their hotel" ON public.staff_notes
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Staff can update notes for their hotel" ON public.staff_notes
AS PERMISSIVE FOR UPDATE TO authenticated
USING (user_in_hotel((SELECT auth.uid()), hotel_id))
WITH CHECK (user_in_hotel((SELECT auth.uid()), hotel_id));

CREATE POLICY "Admins can delete notes for their hotel" ON public.staff_notes
AS PERMISSIVE FOR DELETE TO authenticated
USING (is_hotel_admin((SELECT auth.uid()), hotel_id));

-- ============================================================================
-- PART 3: HELPER FUNCTIONS - Ensure they also use optimized patterns
-- ============================================================================

-- Update is_hotel_admin to ensure it's optimized
CREATE OR REPLACE FUNCTION public.is_hotel_admin(_user uuid, _hotel uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    EXISTS (
      SELECT 1
      FROM public.hotel_staff s
      WHERE s.user_id = _user
        AND s.hotel_id = _hotel
        AND s.role IN ('owner','admin')
    ), false
  );
$function$;

-- Update user_in_hotel to ensure it's optimized
CREATE OR REPLACE FUNCTION public.user_in_hotel(_user uuid, _hotel uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.hotel_staff s
    WHERE s.user_id = _user AND s.hotel_id = _hotel
  );
$function$;

-- Update is_last_owner to ensure it has search_path
CREATE OR REPLACE FUNCTION public.is_last_owner(h uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT count(*) FILTER (WHERE role = 'owner') = 1
  FROM public.hotel_staff
  WHERE hotel_id = h;
$function$;

-- ============================================================================
-- PART 4: CREATE INDEXES FOR RLS PERFORMANCE
-- These indexes support the RLS policies for better query performance
-- ============================================================================

-- Index for hotel_staff lookups by user_id (common in RLS)
CREATE INDEX IF NOT EXISTS idx_hotel_staff_user_id ON public.hotel_staff(user_id);

-- Index for hotel_staff lookups by hotel_id (common in RLS)
CREATE INDEX IF NOT EXISTS idx_hotel_staff_hotel_id ON public.hotel_staff(hotel_id);

-- Composite index for user+hotel lookups (most common pattern in RLS)
CREATE INDEX IF NOT EXISTS idx_hotel_staff_user_hotel ON public.hotel_staff(user_id, hotel_id);

-- Index for items hotel_id
CREATE INDEX IF NOT EXISTS idx_items_hotel_id ON public.items(hotel_id);

-- Index for faq_info hotel_id
CREATE INDEX IF NOT EXISTS idx_faq_info_hotel_id ON public.faq_info(hotel_id);

-- Index for staff_notes hotel_id
CREATE INDEX IF NOT EXISTS idx_staff_notes_hotel_id ON public.staff_notes(hotel_id);

-- Index for guest_messages hotel_id
CREATE INDEX IF NOT EXISTS idx_guest_messages_hotel_id ON public.guest_messages(hotel_id);

-- ============================================================================
-- VERIFICATION QUERIES (run these after migration to verify)
-- ============================================================================

-- Uncomment and run these to verify the migration was successful:

-- Check that all functions have search_path set:
-- SELECT proname, prosrc 
-- FROM pg_proc 
-- WHERE pronamespace = 'public'::regnamespace 
--   AND proconfig IS NULL OR NOT 'search_path=public' = ANY(proconfig);

-- Check RLS policies are using SELECT wrapper pattern:
-- SELECT schemaname, tablename, policyname, qual 
-- FROM pg_policies 
-- WHERE schemaname = 'public' 
--   AND qual LIKE '%auth.uid()%' 
--   AND qual NOT LIKE '%SELECT auth.uid()%';

-- ============================================================================
-- ROLLBACK SCRIPT (save this separately in case you need to revert)
-- ============================================================================

/*
-- To rollback, run the original policy definitions from your backup
-- This script doesn't provide automatic rollback as it would require
-- knowing your original policy definitions exactly.

-- You can export current policies before running this migration with:
-- SELECT pg_get_policydef(oid) FROM pg_policy WHERE polrelid = 'public.hotel_staff'::regclass;
*/

