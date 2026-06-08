import { createBrowserClient as createSupabaseBrowserClient } from '@supabase/ssr'

let supabaseClient: ReturnType<typeof createSupabaseBrowserClient> | null = null

export function createClient() {
  if (!supabaseClient) {
    supabaseClient = createSupabaseBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  return supabaseClient
}
