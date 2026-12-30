import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import RespondButtons from "./respond-buttons";

export default async function SwapsPage() {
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

  const { data: requests } = await supabase
    .from("swap_requests")
    .select(
      "id, status, chores(name), requested_by_profile:profiles!swap_requests_requested_by_fkey(display_name, email), requested_to_profile:profiles!swap_requests_requested_to_fkey(display_name, email)",
    )
    .eq("household_id", membership.household_id)
    .order("created_at", { ascending: false });

  const incoming = (requests ?? []).filter(
    (r) => r.requested_to_profile && r.status === "pending",
  );

  return (
    <div className="p-8">
      <h1 className="font-display text-2xl mb-6">Swap Requests</h1>

      <h2 className="font-display text-lg mb-2">Incoming</h2>
      <div className="mb-8 divide-y divide-rule border-t border-rule">
        {incoming.length ? (
          incoming.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between py-3"
            >
              <p className="text-sm">
                {req.requested_by_profile?.display_name ||
                  req.requested_by_profile?.email}{" "}
                wants to swap <strong>{req.chores?.name}</strong> with you
              </p>
              <RespondButtons requestId={req.id} />
            </div>
          ))
        ) : (
          <p className="py-4 text-sm text-ink/50">No incoming requests.</p>
        )}
      </div>

      <h2 className="font-display text-lg mb-2">All requests</h2>
      <div className="divide-y divide-rule border-t border-rule">
        {(requests ?? []).map((req) => (
          <div key={req.id} className="py-3 text-sm text-ink/60">
            {req.chores?.name} ·{" "}
            {req.requested_by_profile?.display_name ||
              req.requested_by_profile?.email}{" "}
            →{" "}
            {req.requested_to_profile?.display_name ||
              req.requested_to_profile?.email}{" "}
            ·{" "}
            <span
              className={
                req.status === "accepted"
                  ? "text-pine"
                  : req.status === "declined"
                    ? "text-red-600"
                    : "text-amber"
              }
            >
              {req.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
