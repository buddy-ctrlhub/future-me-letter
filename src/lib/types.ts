// Capsule status enum
export type CapsuleStatus = 'draft' | 'scheduled' | 'sent' | 'delivered' | 'failed'

// Capsule interface
export interface Capsule {
  id: string
  user_id: string
  title: string | null
  content: string
  status: CapsuleStatus
  delivery_date: string
  timezone: string
  is_public: boolean
  share_token: string | null
  created_at: string
  updated_at: string
  scheduled_at: string
  sent_at: string | null
  lock_edit_at: string
  lock_delete_at: string
  lock_preview_at: string
  images?: string | null
  audio_urls?: string | null
  has_audio?: boolean
}

// User interface (from Supabase Auth)
export interface User {
  id: string
  email: string
  created_at: string
  email_verified: boolean
}

// API Response types
export interface ApiResponse<T = any> {
  success?: boolean
  error?: string
  data?: T
}
