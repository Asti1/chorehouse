"use client";

import { useState } from "react";

const TOOLS = [
  { id: "weekly-summary", label: "Weekly summary" },
  { id: "auto-suggest", label: "Suggest rotation" },
  { id: "nudge", label: "Check overdue" },
  { id: "roast-mode", label: "Roast us" },
  { id: "household-personality", label: "Our personality" },
];

export default function AIPanel({ householdId }: { householdId: string }) {
  const [result, setResult] = useState("");
  const [active, setActive] = useState("");

  async function run(feature: string) {
    setActive(feature);
    setResult("");
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature, householdId }),
      });
      const data = await res.json();
      setResult(data.result || data.error);
    } catch {
      setResult("Something went wrong. Try again.");
    }
    setActive("");
  }

  return (
    <section className="rounded-xl border border-rule bg-white p-5">
      <h2 className="mb-3 font-display text-lg">Ask the house AI</h2>
      <div className="flex flex-wrap gap-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => run(t.id)}
            disabled={!!active}
            className="rounded-full border border-pine px-3 py-1.5 text-sm text-pine disabled:opacity-50"
          >
            {active === t.id ? "Thinking…" : t.label}
          </button>
        ))}
      </div>
      {result && <p className="mt-4 whitespace-pre-line text-sm">{result}</p>}
    </section>
  );
}
