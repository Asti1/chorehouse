import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// NextResponse.next({request}) creates a 'pass-through' response that allows the request to continue to whatever page was requested, unchanged.
// The cookies config is similar to server client, but its request.cookies now not cookieStore from next/headers, thats because middleware works directly with the raw request/response objects, not the higher-level Next.js cookie API.
// The setAll() function does something that looks redundant at first - it sets cookies on request.cookies and creates a fresh NextResponse.next({request}) and sets cookies on that new response too. This is intentional, we need the updated cookies visible to the request continuing on to Server components and the response going back to the browser.
// supabase.auth.getUser() is the actual trigger, calling this checks the current session and if its expired or close to it, automatically refreshes it, which fires our setAll callback with the new tokens.
// We are intentionally using getUser() here and not getSession() because getSession() just reads whatever is in cookies without verifying it against supabase's servers. getUser() actually validates the token with supabase.

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return supabaseResponse;
}
