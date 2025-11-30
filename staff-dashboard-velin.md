# Staff Dashboard (`staff-dashboard`)

## 1) Purpose
- Production-ready hotel staff dashboard MVP. A real product built for hotel operations.
- Priorities: excellent UX, clean architecture, safe data access, scalability, and fast iteration.

## 2) Product Scope
- Live requests board: CRUD on staff requests from table `staff_notes` with real‑time updates.
- Content: manage `items` and `faq_info` tables.
- Staff: basic create/update/delete in `hotel_staff`.
- Hotel config: update departments, languages, defaults in `hotels`.
- Auth: Supabase Auth; all dashboard routes require an authenticated staff user.
- AI/chat policy (simplified by design): Each guest message is handled statelessly. The AI answers from FAQs/items and may create a request. No conversation history is kept.

## 3) Tech & Architecture
- Next.js App Router + React 19 + TypeScript
- Styling: Tailwind CSS v4, shadcn/ui components
- Data: Supabase (Postgres, Auth, Realtime)
- **Client data layer**: TanStack Query (React Query) v5
- **State Management**: Zustand (for global UI state)
- **Testing**: Vitest (Unit), Playwright (E2E) - dependencies installed, config pending
- SSR where appropriate (protected routes use server checks)

### Key directories
- `src/app` pages/layouts, server components where needed
- `src/components` UI and feature components
- `src/hooks` feature hooks: `useRequests`, `useRequestsRealtime`, `useItems`, `useFAQs`, `useStaffManagement`, `useHotelManagement`, `useProfile`
  - `useRequests` handles all request types including recurring tasks (status='recurring')
- `src/services` side‑effect helpers for request creation/update
- `src/lib/supabase` browser/server clients and generated types
- `src/store` global state stores (Zustand)

## 4) Data Model (minimal set used here)
- `hotels`: id, departments[], languages[], default_language, timezone
- `hotel_staff`: id, user_id, hotel_id, name, role, department[], email
- `items`: id, hotel_id, item, description, department, is_active
- `faq_info`: id, hotel_id, title, content, is_active
- `staff_notes`: id, hotel_id, room_number, guest_display_name, note_content, department, status, priority, is_active, created_by_name, created_by_staff_id, fulfilled_at, fulfilled_by_staff_id, fulfilled_by_name, cancelled_on, cancelled_by_name, cancelled_by_staff_id, reactivated_on, reactivated_by_name, reactivated_by_staff_id, updated_at, updated_by_staff_id, updated_by_name, tracking_code, scheduled_for, frequency, scheduled_day, next_run, last_run
  - Regular tasks: status='pending', 'in_progress', 'completed', 'cancelled'
  - Scheduled tasks: status='scheduled', scheduled_for set. When scheduled_for time arrives, status changes to 'pending', scheduled_for is copied to reactivated_on, and notification is sent
  - Recurring tasks: status='recurring', frequency/scheduled_day/next_run/last_run set
  - Cancellation tracking: cancelled_on, cancelled_by_name, cancelled_by_staff_id set when status='cancelled'
  - Reactivation tracking: reactivated_on, reactivated_by_name, reactivated_by_staff_id set when a completed/cancelled task is moved back to pending, OR when a scheduled task is activated (scheduled_for copied to reactivated_on)
  - Sorting behavior: Reactivated tasks (including activated scheduled tasks) sort by reactivated_on (not created_at) to appear at the top of the "Received" list

All queries must be filtered by `hotel_id` via RLS. Client code derives `hotel_id` by looking up the current user's `hotel_staff` profile.

## 4.1) Authentication & Invitations
- **Staff invitations**: 
  - Admins/owners invite staff via the "Add Staff" modal
  - Backend calls `supabase.auth.admin.inviteUserByEmail()` with the service role key
  - Supabase Auth automatically sends invitation email via configured SMTP
  - New user receives email with link to set their password
  - On password setup, user gains access to the dashboard
  - Email template customizable in Supabase Dashboard → Auth → Email Templates → "Invite user"
  
- **Password reset**: 
  - Staff can request password reset via `/reset` page (self-service)
  - Admins can trigger reset for any staff member via Staff Management table
  - Uses `supabase.auth.resetPasswordForEmail()` 
  - Sends reset email via Supabase Auth's configured SMTP
  - Reset link valid for 60 minutes
  - Email template customizable in Supabase Dashboard → Auth → Email Templates → "Reset password"
  
- **Email configuration**: 
  - Configure SMTP in Supabase Dashboard → Project Settings → Auth → SMTP Settings
  - Supports custom SMTP providers (SendGrid, Mailgun, AWS SES, etc.)
  - For production: enable Custom SMTP and add provider credentials
  - For development: use Supabase's built-in email service (rate-limited)
  
- **Required environment variables**:
  - `SUPABASE_SERVICE_ROLE_KEY`: Required for admin.inviteUserByEmail() in `/api/staff/invite`
  - Never expose this key client-side; only use in API routes
  - Get from: Supabase Dashboard → Settings → API → service_role key

## 5) Security & RLS
- Only authenticated staff can access dashboard routes.
- RLS is assumed on all tables, keyed on `hotel_id` (and `user_id` for staff profiles).
- Client code never trusts inputs; sanitize text fields used in forms.
- **Department access rules**:
  - Users with 'front_desk' in their departments array OR owners: can see ALL requests + have access to department filter dropdown
  - All other users: can see ONLY requests from their departments + no department filter UI (automatically filtered)

## 6) Realtime & Notifications
- Realtime channel per hotel: subscribes to changes on `staff_notes` filtered by `hotel_id`.
- Deduplicate subscriptions using a global guard to avoid double subscribe in Strict Mode/HMR.
- **Push notifications**: Sent via Edge Function (`send-new-request-notification`) with smart batching and role-based targeting.
  
### Notification Rules:
- **New requests**: Instant notification to department staff and front desk (NOT owners/GM)
- **Overdue tasks** (pending >1 hour): 
  - Checked every 10 minutes
  - Batched: Single summary if ≥2 tasks, individual notification if 1 task
  - 90-minute follow-up window (won't spam repeatedly)
  - Front desk uses "There are X tasks" wording, department staff uses "You have X tasks"
- **Quiet hours** (22:00-07:00): Only front desk receives notifications
- **Morning summary** (07:00): All roles receive overnight overdue task summary
- **Owners/GM**: Only receive morning summary, not regular notifications
- **Notification cooldown**: throttled per staff member via `hotel_staff.last_notification_sent_at`, automatically refreshed when notifications send

## 6.1) Recurring Tasks System
- **Client-side creation**: Staff creates recurring tasks through dashboard with frequency (daily/weekly/biweekly/monthly), time, and day settings
- **Timezone handling**: Client calculates `recurring_next_run` in UTC using hotel timezone via `calculateNextRunUTC()` function in `lib/utils/timezone.ts`
- **Edge Function processing**: Supabase Edge Function `process-recurring-tasks` runs every minute via pg_cron:
  - Finds recurring tasks where `recurring_next_run <= NOW()`
  - Creates new pending requests (status='pending') from recurring templates
  - Updates recurring task with new `recurring_next_run` timestamp
  - Uses consistent timezone logic (shared utility)
  - Triggers `send-new-request-notification` for the new request
- **Notifications**: New pending requests trigger standard notification flow
- **Status**: Recurring tasks have status='recurring' and are never auto-completed; they remain active to generate future requests

## 7) UX Notes
- Responsive layout with dark/light themes. Keyboard/focus visible by default.
- Tables are paginated or virtualized where needed, with SWR caching.
- Toasts for success/error feedback.
- **Consistent loading states**: All pages use centered loading spinner (h-8 w-8, text-primary) with descriptive text for better UX consistency.

## 8) Database Triggers
- **No automatic triggers on staff_notes**: The `edited_*` and `fulfilled_*` fields are set manually in application code, not via database triggers
- This prevents unwanted metadata updates during system operations (e.g., updating notification cooldowns, recurring task scheduling)
- Manual approach gives precise control over when something is considered an "edit" vs system update

## 9) Non‑Goals (intentional for MVP scope)
- No long chat history or retrieval chains in AI chat.
- Advanced email analytics and tracking are deferred to v2.
- Only the minimal entities/columns needed for MVP are implemented.

## 10) Setup
- **Environment Variables**:
  - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon/public key
  - `SUPABASE_SERVICE_ROLE_KEY`: Service role key (server-side only, for invitations)
  - `NEXT_PUBLIC_SITE_URL`: Your deployment URL (for email redirect links)
  
- **Supabase Configuration**:
  1. Set up custom SMTP in Supabase Dashboard → Auth → SMTP Settings
  2. Customize email templates in Auth → Email Templates
  3. Configure redirect URLs in Auth → URL Configuration
  
- **Vercel Deployment**: 
  - Add all environment variables in Vercel dashboard
  - Connect Git repo and deploy with default Next.js settings
  - Ensure `SUPABASE_SERVICE_ROLE_KEY` is added securely

## 11) AI Assistant Guidance
- Prefer adding logic inside `src/hooks/*` to keep components thin.
- When adding features, secure by `hotel_id` first; then implement UI.
- Keep code readable and typed; avoid `any`.
- **Testing**: Prefer Vitest for unit tests and Playwright for E2E.
- **State**: Use Zustand for global UI state.

This file is optimized for tool use—short, precise, and aligned to what exists in the repo.
