import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL  = 'https://vgptrbvllbqbdzuottux.supabase.co';
const SUPABASE_ANON = 'sb_publishable_m1K50QlRrAm7TEP9Z_Z41A_LSxNywoH';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
