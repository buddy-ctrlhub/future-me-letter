import { createBrowserClient as createSupabaseBrowserClient } from '@supabase/ssr'

let supabaseClient: ReturnType<typeof createSupabaseBrowserClient> | null = null

export function createClient() {
  if (typeof window === 'undefined') return null as any
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null as any
  if (!supabaseClient) {
    supabaseClient = createSupabaseBrowserClient(url, anonKey)
  }
  return supabaseClient
}
