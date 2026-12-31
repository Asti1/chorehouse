import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import MarkReadLink from "./mark-read-link";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, message, link, read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="font-display text-2xl mb-6">Notifications</h1>

      <div className="max-w-lg divide-y divide-rule border-t border-rule">
        {notifications?.length ? (
          notifications.map((n) => <MarkReadLink key={n.id} notification={n} />)
        ) : (
          <p className="py-6 text-ink/50">No notifications yet.</p>
        )}
      </div>
    </div>
  );
}
