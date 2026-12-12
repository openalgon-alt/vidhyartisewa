import { createBrowserClient } from '@supabase/ssr'

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://tauhscbkagspofmfbqlx.supabase.co'

const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhdWhzY2JrYWdzcG9mbWZicWx4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3NzQ2NjMsImV4cCI6MjA5NzM1MDY2M30.RwP6pdeWZA0s8pd0l4M_5BbogOByf51UskrMLnNXeGQ'

export const createClient = () =>
  createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
