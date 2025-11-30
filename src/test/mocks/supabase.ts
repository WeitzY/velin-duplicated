import { vi } from 'vitest'

// Mock Supabase auth user
export const mockUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
}

// Mock staff profile
export const mockStaffProfile = {
  id: 'test-staff-id',
  user_id: 'test-user-id',
  hotel_id: 'test-hotel-id',
  name: 'Test Staff',
  role: 'admin',
  department: ['front_desk'],
  email: 'test@example.com',
}

// Mock hotel data
export const mockHotel = {
  id: 'test-hotel-id',
  name: 'Test Hotel',
  departments: ['front_desk', 'housekeeping', 'maintenance', 'concierge'],
  languages: ['en', 'es'],
  default_language: 'en',
  timezone: 'America/New_York',
}

// Mock staff note/request
export const mockStaffNote = {
  id: 'test-note-id',
  hotel_id: 'test-hotel-id',
  room_number: '101',
  guest_display_name: 'John Doe',
  note_content: 'Test request content',
  department: 'housekeeping',
  status: 'pending',
  priority: 'normal',
  is_active: true,
  created_at: new Date().toISOString(),
  created_by_name: 'Test Staff',
  created_by_staff_id: 'test-staff-id',
  fulfilled_at: null,
  fulfilled_by_staff_id: null,
  fulfilled_by_name: null,
  cancelled_on: null,
  cancelled_by_name: null,
  cancelled_by_staff_id: null,
  reactivated_on: null,
  reactivated_by_name: null,
  reactivated_by_staff_id: null,
  updated_at: null,
  updated_by_staff_id: null,
  updated_by_name: null,
  tracking_code: null,
  scheduled_for: null,
  recurring_frequency: null,
  recurring_day: null,
  recurring_time: null,
  recurring_next_run: null,
  recurring_last_run: null,
}

// Create mock Supabase client
export function createMockSupabaseClient() {
  const mockFrom = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
  })

  const mockAuth = {
    getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    getSession: vi.fn().mockResolvedValue({ data: { session: { user: mockUser } }, error: null }),
    signInWithPassword: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
  }

  const mockChannel = vi.fn().mockReturnValue({
    on: vi.fn().mockReturnThis(),
    subscribe: vi.fn().mockReturnValue({ status: 'SUBSCRIBED' }),
    unsubscribe: vi.fn(),
  })

  return {
    from: mockFrom,
    auth: mockAuth,
    channel: mockChannel,
    removeChannel: vi.fn(),
  }
}

// Helper to mock Supabase module
export function mockSupabaseModule() {
  const mockClient = createMockSupabaseClient()
  
  vi.mock('@/lib/supabase/client', () => ({
    createClient: vi.fn(() => mockClient),
  }))

  return mockClient
}

