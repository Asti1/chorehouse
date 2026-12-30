import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { logout } from "@/lib/actions/auth";
import NotificationBell from "./notification-bell";
export default async function Nav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: membership } = await supabase
    .from("household_members")
    .select("households(name)")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <nav className="border-b border-rule bg-paper px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-5">
          <Link href="/dashboard" className="font-display text-lg">
            ChoreHouse
          </Link>
          {membership?.households && (
            <Link
              href="/household"
              className="rounded-full bg-pine-light px-3 py-1 text-sm text-pine"
            >
              {membership.households.name}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-6 text-sm">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/chores">Chores</Link>
          <Link href="/household">Household</Link>
          <Link href="/swaps" className="text-sm">
            Swaps
          </Link>
          <Link href="/leaderboard" className="text-sm">
            Leaderboard
          </Link>
          <NotificationBell userId={user.id} />
          <form action={logout}>
            <button type="submit" className="text-ink/50 underline">
              Log out
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}
