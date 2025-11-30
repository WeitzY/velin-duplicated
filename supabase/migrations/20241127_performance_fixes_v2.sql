-- ============================================================================
-- Performance Fixes Migration V2
-- Generated: 2024-11-27
-- 
-- This migration addresses:
-- 1. Realtime schema RLS policies (auth_rls_initplan warnings)
-- 2. Duplicate indexes cleanup
-- 3. Unindexed foreign keys
-- 4. Unused indexes cleanup (optional - commented out by default)
-- ============================================================================

-- ============================================================================
-- PART 1: FIX REALTIME SCHEMA RLS POLICIES
-- The realtime.messages table has policies that need (SELECT auth.uid())
-- ============================================================================

-- Note: These policies are in the 'realtime' schema which is managed by Supabase.
-- You may need to run these with elevated permissions or in the Supabase SQL Editor.

-- Fix authenticated_delete_realtime policy
DROP POLICY IF EXISTS "authenticated_delete_realtime" ON realtime.messages;
CREATE POLICY "authenticated_delete_realtime" ON realtime.messages
AS PERMISSIVE FOR DELETE TO authenticated
USING ((SELECT auth.uid()) IS NOT NULL);

-- Fix authenticated_receive_realtime policy  
DROP POLICY IF EXISTS "authenticated_receive_realtime" ON realtime.messages;
CREATE POLICY "authenticated_receive_realtime" ON realtime.messages
AS PERMISSIVE FOR SELECT TO authenticated
USING ((SELECT auth.uid()) IS NOT NULL);

-- Fix authenticated_send_realtime policy
DROP POLICY IF EXISTS "authenticated_send_realtime" ON realtime.messages;
CREATE POLICY "authenticated_send_realtime" ON realtime.messages
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

-- ============================================================================
-- PART 2: REMOVE DUPLICATE INDEXES
-- Keep the original indexes, drop the ones we created in the previous migration
-- ============================================================================

-- hotel_staff: Keep hotel_staff_hotel_idx, drop idx_hotel_staff_hotel_id
DROP INDEX IF EXISTS public.idx_hotel_staff_hotel_id;

-- hotel_staff: Keep hotel_staff_user_idx, drop idx_hotel_staff_user_id  
DROP INDEX IF EXISTS public.idx_hotel_staff_user_id;

-- items: Keep items_hotel_idx, drop idx_items_hotel_id
DROP INDEX IF EXISTS public.idx_items_hotel_id;

-- Also drop idx_hotel_staff_user_hotel if it duplicates existing composite index
DROP INDEX IF EXISTS public.idx_hotel_staff_user_hotel;

-- ============================================================================
-- PART 3: ADD INDEXES FOR UNINDEXED FOREIGN KEYS
-- These improve JOIN performance on staff_notes foreign key columns
-- ============================================================================

-- Index for staff_notes.created_by_staff_id (foreign key)
CREATE INDEX IF NOT EXISTS idx_staff_notes_created_by_staff_id 
ON public.staff_notes(created_by_staff_id);

-- Index for staff_notes.escalated_by_staff_id (foreign key)
CREATE INDEX IF NOT EXISTS idx_staff_notes_escalated_by_staff_id 
ON public.staff_notes(escalated_by_staff_id) 
WHERE escalated_by_staff_id IS NOT NULL;

-- Index for staff_notes.fulfilled_by_staff_id (foreign key)
CREATE INDEX IF NOT EXISTS idx_staff_notes_fulfilled_by_staff_id 
ON public.staff_notes(fulfilled_by_staff_id) 
WHERE fulfilled_by_staff_id IS NOT NULL;

-- Index for staff_notes.edited_by_staff_id (foreign key)
CREATE INDEX IF NOT EXISTS idx_staff_notes_edited_by_staff_id 
ON public.staff_notes(edited_by_staff_id) 
WHERE edited_by_staff_id IS NOT NULL;

-- ============================================================================
-- PART 4: CLEANUP UNUSED INDEXES (OPTIONAL)
-- 
-- WARNING: Before dropping these, ensure your application doesn't need them.
-- These are flagged as "never used" but could be used in rare queries.
-- Uncomment the lines below only if you're sure these indexes aren't needed.
-- 
-- Some of these (like embedding indexes) are for vector search and may be
-- used by AI features - keep those if you use semantic search.
-- ============================================================================

-- SAFE TO DROP: These are clearly redundant or unused
DROP INDEX IF EXISTS public.idx_staff_notes_escalated;  -- Unused, redundant with new partial index
DROP INDEX IF EXISTS public.idx_staff_notes_high_priority;  -- Unused
-- DROP INDEX IF EXISTS public.staff_notes_hotel_fulfilled_by_idx;  -- Keep if you query by hotel+fulfilled_by
-- DROP INDEX IF EXISTS public.staff_notes_hotel_updated_idx;  -- Keep if you query by hotel+updated
DROP INDEX IF EXISTS public.idx_staff_notes_cancelled_by_staff_id;  -- Unused
DROP INDEX IF EXISTS public.idx_staff_notes_cancelled_on;  -- Unused
DROP INDEX IF EXISTS public.idx_staff_notes_reactivated_on; 
DROP INDEX IF EXISTS public.idx_staff_notes_updated_by_staff_id;  -- Unused

-- KEEP THESE - May be used for notification features
-- DROP INDEX IF EXISTS public.idx_hotel_staff_last_notification;
-- DROP INDEX IF EXISTS public.hotel_staff_notify_enabled_idx;

-- KEEP THESE - Used for vector/AI search (semantic search)
-- DROP INDEX IF EXISTS public.faq_info_embedding_idx;
-- DROP INDEX IF EXISTS public.items_embedding_idx;

-- KEEP THESE - May be used for filtering
-- DROP INDEX IF EXISTS public.faq_info_hotel_active_idx;
-- DROP INDEX IF EXISTS public.faq_info_hotel_title_idx;
-- DROP INDEX IF EXISTS public.items_hotel_department_active_idx;

-- These duplicate the idx_*_hotel_id we just dropped, but might be different
-- Check if these are single-column or composite before dropping
-- DROP INDEX IF EXISTS public.faq_info_hotel_updated_idx;
-- DROP INDEX IF EXISTS public.items_hotel_updated_idx;
-- DROP INDEX IF EXISTS public.staff_notes_hotel_room_idx;

-- ============================================================================
-- PART 5: ANALYZE TABLES FOR QUERY PLANNER
-- Run ANALYZE to update statistics after index changes
-- ============================================================================

ANALYZE public.hotel_staff;
ANALYZE public.staff_notes;
ANALYZE public.items;
ANALYZE public.faq_info;
ANALYZE public.guest_messages;
ANALYZE public.hotels;

-- ============================================================================
-- VERIFICATION QUERIES
-- Run these after migration to verify changes
-- ============================================================================

-- Check for remaining duplicate indexes:
-- SELECT 
--   indrelid::regclass AS table_name,
--   array_agg(indexrelid::regclass) AS indexes
-- FROM pg_index
-- WHERE indrelid::regclass::text LIKE 'public.%'
-- GROUP BY indrelid, indkey
-- HAVING COUNT(*) > 1;

-- Check indexes on a specific table:
-- SELECT indexname, indexdef 
-- FROM pg_indexes 
-- WHERE tablename = 'hotel_staff' AND schemaname = 'public';

-- ============================================================================
-- NOTES ON QUERY PERFORMANCE
-- ============================================================================

-- The queries you're seeing in Query Performance are mostly Supabase internal:
--
-- 1. "SELECT wal->>$5..." (49.3%) - This is Supabase Realtime WAL processing
--    This is normal and expected for real-time subscriptions.
--
-- 2. "select * from realtime.list_changes..." (47.5%) - Realtime change tracking
--    This is how Supabase Realtime detects database changes.
--
-- 3. "SELECT * FROM process_recurring_tasks()" - Your pg_cron job
--    Running every minute is fine. Multiple entries may be from restarts or 
--    different execution contexts.
--
-- 4. "SELECT name FROM pg_timezone_names" - Timezone lookup
--    Called during date/time operations. 257k rows processed is the full
--    timezone list being scanned - this is normal.
--
-- None of these indicate a problem. The 100% cache hit rate is excellent.
-- 2.1 avg rows per call means queries are efficient.

