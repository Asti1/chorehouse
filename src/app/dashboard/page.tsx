import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import AIPanel from "@/components/ai-panel";

const TIME_ZONE = "America/Los_Angeles";

const formatDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, households(name)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) redirect("/household");

  const householdId = membership.household_id;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  const end = new Date(`${today}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  const weekEnd = end.toISOString().slice(0, 10);

  const [{ data: members }, { data: duties }, { data: entries }] =
    await Promise.all([
      supabase
        .from("household_members")
        .select("user_id, profiles(display_name, email)")
        .eq("household_id", householdId),
      supabase
        .from("chores")
        .select("id, name")
        .eq("household_id", householdId)
        .eq("is_roster_duty", true),
      supabase
        .from("chore_roster_entries")
        .select("chore_id, duty_date, assignee_ids")
        .eq("household_id", householdId)
        .gte("duty_date", today)
        .order("duty_date"),
    ]);

  const names = new Map(
    (members ?? []).map((m) => [
      m.user_id,
      m.profiles?.display_name || m.profiles?.email.split("@")[0] || "Unknown",
    ]),
  );
  const dutyNames = new Map((duties ?? []).map((d) => [d.id, d.name]));
  const myNext = (entries ?? []).find((e) => e.assignee_ids.includes(user.id));
  const week = (entries ?? []).filter((e) => e.duty_date <= weekEnd);

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-6 py-8">
      <h1 className="font-display text-3xl">Hi {names.get(user.id)}</h1>

      <section className="rounded-xl bg-pine-light p-6">
        <p className="text-sm text-pine">Your next turn</p>
        {myNext ? (
          <>
            <p className="mt-1 font-display text-2xl">
              {dutyNames.get(myNext.chore_id)}
            </p>
            <p className="mt-1 text-sm">
              {myNext.duty_date === today
                ? "Today"
                : formatDay(myNext.duty_date)}{" "}
              · {myNext.assignee_ids.map((id) => names.get(id)).join(" & ")}
            </p>
          </>
        ) : (
          <p className="mt-1">Nothing scheduled for you yet.</p>
        )}
      </section>

      <section className="rounded-xl border border-rule bg-white p-5">
        <h2 className="mb-2 font-display text-lg">This week</h2>
        {week.length ? (
          <div className="divide-y divide-rule">
            {week.map((e) => (
              <div
                key={`${e.chore_id}-${e.duty_date}`}
                className="grid grid-cols-3 gap-3 py-2.5 text-sm"
              >
                <span className="text-ink/60">{formatDay(e.duty_date)}</span>
                <span className="font-medium">{dutyNames.get(e.chore_id)}</span>
                <span>
                  {e.assignee_ids.map((id) => names.get(id)).join(" & ")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm">
            <p className="mb-3 text-ink/60">
              {duties?.length
                ? "No turns in the next 7 days."
                : "Start here: invite your housemates from the Household tab, then add your first rotating chore."}
            </p>
            <Link
              href="/chores"
              className="inline-block rounded-full bg-pine px-4 py-2 text-white"
            >
              Set up a chore
            </Link>
          </div>
        )}
      </section>

      <AIPanel householdId={householdId} />
    </main>
  );
}
