export const apiUrl = process.env.EXPO_PUBLIC_TRIPPATH_API_URL ?? 'http://localhost:4000/api/v1'
export const siteUrl = (process.env.EXPO_PUBLIC_TRIPPATH_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
export const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
