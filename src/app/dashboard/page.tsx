import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, households(name, invite_code)")
    .eq("user_id", user.id)
    .single();

  const household = membership?.households;

  const today = new Date().toISOString().slice(0, 10);
  const { data: myOverdueChores } = membership
    ? await supabase
        .from("chores")
        .select("id, name")
        .eq("household_id", membership.household_id)
        .eq("assigned_to", user.id)
        .lt("due_date", today)
    : { data: null };

  return (
    <div className="p-8">
      <h1 className="font-display text-2xl">Welcome, {user.email}</h1>

      {myOverdueChores && myOverdueChores.length > 0 && (
        <div className="mt-4 max-w-md rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">
            You have {myOverdueChores.length} overdue chore
            {myOverdueChores.length === 1 ? "" : "s"}:{" "}
            {myOverdueChores.map((c) => c.name).join(", ")}
          </p>
        </div>
      )}

      {membership && household ? (
        <Link
          href="/household"
          className="mt-6 block max-w-md rounded-lg border border-rule bg-white p-5 transition-colors hover:border-pine"
        >
          <p className="font-display text-xl">{household.name}</p>
          <p className="mt-1 text-sm text-ink/60">
            Invite code{" "}
            <span className="font-mono">{household.invite_code}</span>
          </p>
          <p className="mt-3 text-sm text-pine">View household</p>
        </Link>
      ) : (
        <div className="mt-6 max-w-md rounded-lg border border-amber/40 bg-amber-light p-5">
          <p>You&apos;re not in a household yet.</p>
          <Link
            href="/household"
            className="mt-2 inline-block text-amber underline"
          >
            Create or join one
          </Link>
        </div>
      )}
    </div>
  );
}
