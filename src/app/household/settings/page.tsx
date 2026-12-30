import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AISettingsForm from "./ai-settings-form";

export default async function HouseholdSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, households(name, ai_provider, ai_api_key)")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    redirect("/household");
  }

  const household = membership.households;

  return (
    <div className="p-8">
      <h1 className="font-display text-2xl mb-6">Household Settings</h1>

      <div className="max-w-lg rounded-lg border border-rule bg-white p-6">
        <h2 className="font-display text-lg mb-2">AI Provider</h2>
        <p className="text-sm text-ink/60 mb-4">
          By default, AI features use a shared free-tier model. You can
          optionally provide your own API key for better quality results — this
          applies to everyone in your household.
        </p>

        <AISettingsForm
          householdId={membership.household_id}
          currentProvider={household?.ai_provider ?? ""}
          hasCustomKey={!!household?.ai_api_key}
        />
      </div>
    </div>
  );
}
