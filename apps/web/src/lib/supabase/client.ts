"use client";

import { createBrowserSupabaseClient } from "@hw/database";
import { getPublicEnv } from "@/lib/env";

type BrowserClient = ReturnType<typeof createBrowserSupabaseClient>;

let client: BrowserClient | null = null;

/** Singleton browser client (anon key only - RLS still applies). */
export function getSupabaseBrowserClient(): BrowserClient {
  if (!client) {
    const env = getPublicEnv();
    client = createBrowserSupabaseClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    );
  }
  return client;
}
