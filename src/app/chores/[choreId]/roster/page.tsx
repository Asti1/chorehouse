import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import RosterForm from "./roster-form";

export default async function RosterPage({
  params,
}: {
  params: Promise<{ choreId: string }>;
}) {
  const { choreId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: chore } = await supabase
    .from("chores")
    .select("name, household_id")
    .eq("id", choreId)
    .single();

  if (!chore) redirect("/chores");

  const { data: entries } = await supabase
    .from("chore_roster_entries")
    .select("duty_date, assignee_ids")
    .eq("chore_id", choreId)
    .order("duty_date", { ascending: true });

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, profiles(display_name, email)")
    .eq("household_id", chore.household_id);

  const nameById = new Map(
    (members ?? []).map((m) => [
      m.user_id,
      m.profiles?.display_name || m.profiles?.email || "Unknown",
    ]),
  );

  const today = new Date().toISOString().slice(0, 10);

  const grouped = new Map<string, typeof entries>();
  for (const entry of entries ?? []) {
    const monthKey = entry.duty_date.slice(0, 7);
    if (!grouped.has(monthKey)) grouped.set(monthKey, []);
    grouped.get(monthKey)!.push(entry);
  }

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="font-display text-2xl mb-2">{chore.name} — Roster</h1>
      <p className="mb-6 text-sm text-ink/60">
        Generate or regenerate the rotating duty schedule below.
      </p>

      <RosterForm
        choreId={choreId}
        householdId={chore.household_id}
        members={members ?? []}
      />

      <div className="mt-8">
        {[...grouped.entries()].map(([monthKey, monthEntries]) => (
          <div key={monthKey} className="mb-6">
            <p className="mb-2 px-1 text-sm font-medium text-ink/50">
              {new Date(monthKey + "-01").toLocaleDateString(undefined, {
                month: "long",
                year: "numeric",
              })}
            </p>
            <div className="divide-y divide-rule rounded-lg border border-rule bg-white">
              {monthEntries!.map((entry, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 px-4 py-2.5 ${entry.duty_date === today ? "bg-pine-light" : ""}`}
                >
                  <span className="w-20 text-sm text-ink/60">
                    {new Date(entry.duty_date).toLocaleDateString(undefined, {
                      weekday: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="text-sm">
                    {entry.assignee_ids
                      .map((id) => nameById.get(id))
                      .join(", ")}
                  </span>
                  {entry.duty_date === today && (
                    <span className="ml-auto text-xs text-pine">Today</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        {(!entries || entries.length === 0) && (
          <p className="text-sm text-ink/50">No roster generated yet.</p>
        )}
      </div>
    </div>
  );
}
