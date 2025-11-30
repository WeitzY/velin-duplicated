# E2E Test Environment Setup

Create a file named `.env.test` in the project root with these variables:

```env
# Supabase Test Instance
NEXT_PUBLIC_SUPABASE_URL=https://your-test-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-test-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-test-service-role-key

# Test User Credentials
# Create this user in your test Supabase database
E2E_TEST_EMAIL=test@example.com
E2E_TEST_PASSWORD=testpassword123

# Base URL for E2E tests (optional, defaults to http://localhost:3000)
E2E_BASE_URL=http://localhost:3000

# Site URL for Supabase auth redirects
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Setup Steps

1. Copy the above environment variables to a new `.env.test` file
2. Create a test user in your Supabase test database
3. Run `npx playwright test` to execute E2E tests

