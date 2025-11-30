-- ============================================================================
-- RLS Performance & Security Improvements
-- 
-- WHAT THIS DOES:
-- Your RLS policies call user_in_hotel() and is_hotel_admin() on EVERY query.
-- These functions look up hotel_staff to check if a user belongs to a hotel.
-- Without proper indexes, PostgreSQL does a slow "sequential scan" of the entire table.
-- With indexes, it does a fast "index scan" (like finding a word in a dictionary vs. reading every page).
-- ============================================================================

-- ============================================================================
-- INDEX 1: Speed up user_in_hotel() and is_hotel_admin()
-- 
-- WHAT IT DOES:
-- When RLS checks "does user X belong to hotel Y?", this index makes it instant.
-- Without this: PostgreSQL scans ALL rows in hotel_staff (slow when you have 1000+ staff)
-- With this: PostgreSQL jumps directly to the matching row (always fast)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_hotel_staff_user_hotel 
ON public.hotel_staff(user_id, hotel_id);

-- ============================================================================
-- INDEX 2: Speed up JOINs on cancelled_by_staff_id
-- 
-- WHAT IT DOES:
-- When you JOIN staff_notes with hotel_staff on cancelled_by_staff_id,
-- this index makes that lookup instant.
-- The "WHERE cancelled_by_staff_id IS NOT NULL" makes it a "partial index" -
-- only rows with a value are indexed (saves space since most rows are NULL).
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_staff_notes_cancelled_by_staff_id 
ON public.staff_notes(cancelled_by_staff_id) 
WHERE cancelled_by_staff_id IS NOT NULL;

-- ============================================================================
-- UPDATE STATISTICS
-- After adding indexes, tell PostgreSQL to update its query planner statistics
-- ============================================================================
ANALYZE public.hotel_staff;
ANALYZE public.staff_notes;

-- ============================================================================
-- DONE! Run this query to verify indexes exist:
-- 
-- SELECT indexname, indexdef 
-- FROM pg_indexes 
-- WHERE tablename IN ('hotel_staff', 'staff_notes') 
-- AND schemaname = 'public';
-- ============================================================================
