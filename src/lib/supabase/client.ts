import { createBrowserClient } from '@supabase/ssr'

// Same project as middleware/server: prefer the public env, keep the known
// project as a build-time fallback so local previews without env still work.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'

let supabaseClient: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  if (!supabaseClient) {
    // Cookie-based storage (not localStorage): the middleware reads the
    // session from cookies, so a password login only survives navigation
    // to /dashboard when the browser client writes cookies too.
    supabaseClient = createBrowserClient(supabaseUrl, supabaseAnonKey)
  }
  return supabaseClient
}
