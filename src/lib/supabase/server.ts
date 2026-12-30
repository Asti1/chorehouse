import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
// cookies() is Next.js's built-in API for reading/writing cookies in server components, server actions and route handlers.
// createServerClient needs to know how to get and set cookies, since the server doesnt have direct access to the browser's cookie jar - it works through the request/response cycle instead. Thats what the getAll/setAll functions wire up.
// The try/catch around setAll exists because Server components cant actually write cookies - only server actions and route handlers can. If this function gets called from a plain server component, the setAll would throw and we catch and ignore that.
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {}
        },
      },
    },
  );
}
