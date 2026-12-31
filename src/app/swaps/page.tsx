import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import RespondButtons from "./respond-buttons";

const formatDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export default async function SwapsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) redirect("/household");

  const { data: requests } = await supabase
    .from("swap_requests")
    .select(
      "id, status, requested_to, chores(name), chore_roster_entries(duty_date), requested_by_profile:profiles!swap_requests_requested_by_fkey(display_name, email), requested_to_profile:profiles!swap_requests_requested_to_fkey(display_name, email)",
    )
    .eq("household_id", membership.household_id)
    .order("created_at", { ascending: false });

  const name = (p: { display_name: string | null; email: string } | null) =>
    p?.display_name || p?.email.split("@")[0] || "Unknown";

  const incoming = (requests ?? []).filter(
    (r) => r.requested_to === user.id && r.status === "pending",
  );

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-6 py-8">
      <h1 className="font-display text-3xl">Swaps</h1>

      <section className="rounded-xl border border-rule bg-white p-5">
        <h2 className="mb-2 font-display text-lg">Waiting for you</h2>
        {incoming.length ? (
          <div className="divide-y divide-rule">
            {incoming.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <p>
                  {name(r.requested_by_profile)} asks you to cover{" "}
                  <strong>{r.chores?.name}</strong>
                  {r.chore_roster_entries &&
                    ` on ${formatDay(r.chore_roster_entries.duty_date)}`}
                </p>
                <RespondButtons requestId={r.id} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink/50">Nothing to answer.</p>
        )}
      </section>

      <section className="rounded-xl border border-rule bg-white p-5">
        <h2 className="mb-2 font-display text-lg">History</h2>
        {requests?.length ? (
          <div className="divide-y divide-rule">
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <p>
                  {r.chores?.name}
                  {r.chore_roster_entries &&
                    `, ${formatDay(r.chore_roster_entries.duty_date)}`}
                  {" · "}
                  {name(r.requested_by_profile)} →{" "}
                  {name(r.requested_to_profile)}
                </p>
                <span
                  className={
                    r.status === "accepted"
                      ? "text-pine"
                      : r.status === "declined"
                        ? "text-red-600"
                        : "text-amber"
                  }
                >
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink/50">No swaps yet.</p>
        )}
      </section>
    </main>
  );
}
