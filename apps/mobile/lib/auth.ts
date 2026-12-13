import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import { supabaseKey, supabaseUrl } from './environment'

export const auth = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: {
      getItem: key => SecureStore.getItemAsync(key),
      setItem: (key, value) => SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY }),
      removeItem: key => SecureStore.deleteItemAsync(key),
    },
  },
}) : null
