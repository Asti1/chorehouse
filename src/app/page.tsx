import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="text-3xl font-semibold">ChoreHouse</h1>
      <p className="text-gray-600">Household chores, made accountable.</p>
      <div className="flex gap-4">
        <Link href="/login" className="rounded border px-4 py-2">
          Log in
        </Link>
        <Link href="/signup" className="rounded bg-black px-4 py-2 text-white">
          Sign up
        </Link>
      </div>
    </div>
  );
}
