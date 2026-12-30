import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
// createBrowserClient is a wrapper from @supabase/ssr around the normal Supabase client, specifically configured to store the auth session in cookies (instead of local storage), which is what the plain supabase-js client does by default. Cookies matter because the server needs to read the session too and local storage is not accessible from the server.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    // The ! after each env variable tells Typescript that trust me this wont be undefined.
  );
}
