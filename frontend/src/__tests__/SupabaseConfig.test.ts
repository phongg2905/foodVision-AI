import { afterEach, expect, it, vi } from 'vitest';
import { getSupabaseConfig } from '../features/auth/supabaseClient';

afterEach(() => vi.unstubAllEnvs());

it('accepts the public key name in the root template and supports the legacy anon name', () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_fixture');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'legacy-public-test-fixture');
  expect(getSupabaseConfig()?.anonKey).toBe('sb_publishable_test_fixture');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
  expect(getSupabaseConfig()?.anonKey).toBe('legacy-public-test-fixture');
});

it('does not initialize auth with template credentials', () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'your-supabase-anon-or-publishable-key');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
  expect(getSupabaseConfig()).toBeNull();
});
