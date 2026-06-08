import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'

let supabaseClient: ReturnType<typeof createSupabaseClient> | null = null

export function createClient() {
  if (!supabaseClient) {
    supabaseClient = createSupabaseClient(supabaseUrl, supabaseAnonKey)
  }
  return supabaseClient
}
