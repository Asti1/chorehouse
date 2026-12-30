import { updateSession } from "@/lib/supabase/middleware";
import { type NextRequest } from "next/server";

// Nextjs specifically looks for something named 'middleware.ts' file and and an exported middleware function. The config.matcher is a regex that tells nextjs which requests should run through this middleware. We exclude static assets like images because there is no point refreshing a session just to serve a .png.

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
