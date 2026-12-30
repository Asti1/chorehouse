"use client";

import { useActionState } from "react";
import { updateAISettings, type ActionState } from "@/lib/actions/household";

const initialState: ActionState = { error: null };

export default function AISettingsForm({
  householdId,
  currentProvider,
  hasCustomKey,
}: {
  householdId: string;
  currentProvider: string;
  hasCustomKey: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    updateAISettings,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="householdId" value={householdId} />

      <select
        name="provider"
        defaultValue={currentProvider}
        className="w-full rounded border border-rule px-3 py-2"
      >
        <option value="">Use shared free model (default)</option>
        <option value="anthropic">Anthropic (Claude)</option>
        <option value="openai">OpenAI</option>
      </select>

      <input
        name="apiKey"
        type="password"
        placeholder={
          hasCustomKey
            ? "Key is set — enter a new one to replace it"
            : "API key"
        }
        className="w-full rounded border border-rule px-3 py-2"
      />

      {hasCustomKey && (
        <p className="text-xs text-ink/50">
          A custom key is currently saved. Leave blank to keep it, or select
          &quot;Use shared free model&quot; and save to remove it.
        </p>
      )}

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-pine px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}
