import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

// Expo only inlines env vars prefixed with EXPO_PUBLIC_ into the JS bundle.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY in .env"
  );
}

// Unauthenticated client (public data only).
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    // AsyncStorage touches `window` during SSR on web, so skip it there.
    ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Client that sends the signed-in Clerk user's session token to Supabase,
// so RLS policies can use auth.jwt() ->> 'sub' (the Clerk user id).
export function createClerkSupabaseClient(
  getToken: () => Promise<string | null>
) {
  return createClient(supabaseUrl!, supabaseKey!, {
    async accessToken() {
      return (await getToken()) ?? null;
    },
  });
}
