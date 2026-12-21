import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://ivqeaccutteiuwgmgenl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml2cWVhY2N1dHRlaXV3Z21nZW5sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg0NTQxMTcsImV4cCI6MjEwNDAzMDExN30.SQpH5b6k7W5bpi-M7_c0G5rTfStArBBpe4y3ZuCI9bE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});