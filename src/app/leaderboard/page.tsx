import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function LeaderboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    redirect("/household");
  }

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, profiles(display_name, email)")
    .eq("household_id", membership.household_id);

  const { data: logs } = await supabase
    .from("chore_logs")
    .select("completed_by, chores(points)")
    .eq("household_id", membership.household_id);

  const today = new Date().toISOString().slice(0, 10);
  const { data: overdueChores } = await supabase
    .from("chores")
    .select("assigned_to, points")
    .eq("household_id", membership.household_id)
    .not("assigned_to", "is", null)
    .lt("due_date", today);

  const scores = new Map<string, number>();
  for (const member of members ?? []) {
    scores.set(member.user_id, 0);
  }

  for (const log of logs ?? []) {
    const points = log.chores?.points ?? 0;
    scores.set(log.completed_by, (scores.get(log.completed_by) ?? 0) + points);
  }

  for (const chore of overdueChores ?? []) {
    if (!chore.assigned_to) continue;
    scores.set(
      chore.assigned_to,
      (scores.get(chore.assigned_to) ?? 0) - chore.points,
    );
  }

  const ranked = (members ?? [])
    .map((member) => ({
      name:
        member.profiles?.display_name || member.profiles?.email || "Unknown",
      points: scores.get(member.user_id) ?? 0,
    }))
    .sort((a, b) => b.points - a.points);

  return (
    <div className="mx-auto max-w-2xl p-8">
      <h1 className="font-display text-2xl mb-6">Leaderboard</h1>

      <div className="max-w-lg divide-y divide-rule border-t border-rule">
        {ranked.map((entry, i) => (
          <div key={i} className="flex items-center justify-between py-3">
            <span className="font-display text-lg">
              {i + 1}. {entry.name}
            </span>
            <span className={entry.points < 0 ? "text-red-600" : "text-pine"}>
              {entry.points} pts
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
