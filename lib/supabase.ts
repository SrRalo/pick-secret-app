import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Faltan las variables de entorno de Supabase')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Profile = {
  id: string
  username: string
  avatar_url: string | null
  created_at: string
}

export type Post = {
  id: string
  user_id: string
  image_url: string
  title: string | null
  description: string | null
  has_secret: boolean
  likes_count: number
  comments_count: number
  created_at: string
  profiles: Profile
}

export type Like = {
  id: string
  user_id: string
  post_id: string
  created_at: string
}

export type Comment = {
  id: string
  post_id: string
  user_id: string
  content: string
  created_at: string
  profiles: Profile
}