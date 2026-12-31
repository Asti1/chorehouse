import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { saveNames } from "@/lib/actions/settings";
import AISettingsForm from "@/app/household/settings/ai-settings-form";

const field = "mt-1 w-full rounded border border-rule px-3 py-2";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, households(name, ai_provider, ai_api_key)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership?.households) redirect("/household");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-6 py-8">
      <h1 className="font-display text-3xl">Settings</h1>

      <form
        action={saveNames}
        className="space-y-3 rounded-xl border border-rule bg-white p-5"
      >
        <h2 className="font-display text-lg">Names</h2>
        <input
          type="hidden"
          name="householdId"
          value={membership.household_id}
        />
        <label className="block text-sm">
          Your name
          <input
            name="myName"
            defaultValue={profile?.display_name ?? ""}
            className={field}
          />
        </label>
        <label className="block text-sm">
          House name
          <input
            name="houseName"
            defaultValue={membership.households.name}
            required
            className={field}
          />
        </label>
        <button className="rounded-full bg-pine px-4 py-2 text-sm text-white">
          Save
        </button>
      </form>

      <section className="rounded-xl border border-rule bg-white p-5">
        <h2 className="mb-3 font-display text-lg">AI provider</h2>
        <AISettingsForm
          householdId={membership.household_id}
          currentProvider={membership.households.ai_provider ?? ""}
          hasCustomKey={!!membership.households.ai_api_key}
        />
      </section>
    </main>
  );
}
