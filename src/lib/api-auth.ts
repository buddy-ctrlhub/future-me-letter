import { createClient } from '@/lib/supabase/server'

/**
 * Shared auth for API routes: one place decides who is signed in.
 * Callers turn the null user into their own 401 response.
 */
export async function getApiUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}
