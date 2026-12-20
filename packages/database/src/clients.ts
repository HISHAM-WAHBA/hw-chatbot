import { createBrowserClient, createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export interface CookieToSet {
  name: string;
  value: string;
  options?: CookieOptions;
}

/**
 * Framework-agnostic cookie adapter. In Next.js it is implemented with
 * `cookies()` from `next/headers`; in tests with an in-memory map.
 */
export interface CookieAdapter {
  getAll(): { name: string; value: string }[];
  setAll(cookies: CookieToSet[]): void;
}

/** Browser client (anon key only, subject to RLS). */
export function createBrowserSupabaseClient(url: string, anonKey: string) {
  return createBrowserClient(url, anonKey);
}

/** Request-scoped server client bound to the caller's auth cookies. */
export function createServerSupabaseClient(url: string, anonKey: string, cookies: CookieAdapter) {
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookies.getAll(),
      setAll: (cookiesToSet) => cookies.setAll(cookiesToSet),
    },
  });
}

/**
 * Service-role client. Bypasses RLS: server-only, and every query must be
 * explicitly tenant-scoped by the caller.
 */
export function createServiceSupabaseClient(url: string, serviceRoleKey: string) {
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
