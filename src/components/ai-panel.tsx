"use client";

import { useState } from "react";

const TOOLS = [
  {
    id: "weekly-summary",
    title: "Week in review",
    about: "Who did what in the last 7 days",
  },
  {
    id: "roast-mode",
    title: "Roast us",
    about: "Friendly teasing for whoever did least",
  },
  {
    id: "household-personality",
    title: "House personality",
    about: "What your habits say about you",
  },
];

export default function AIPanel({ householdId }: { householdId: string }) {
  const [active, setActive] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function run(feature: string) {
    setActive(feature);
    setLoading(true);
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
    setLoading(false);
  }

  return (
    <section>
      <h2 className="mb-2 font-display text-lg">Ask the house AI</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => run(t.id)}
            disabled={loading}
            aria-pressed={active === t.id}
            className={`rounded-lg border border-rule p-3 text-left disabled:opacity-60 ${active === t.id ? "bg-pine-light" : ""}`}
          >
            <span className="block text-sm font-bold">{t.title}</span>
            <span className="block text-xs text-ink/60">{t.about}</span>
          </button>
        ))}
      </div>

      {active && (
        <div
          aria-live="polite"
          className="mt-3 rounded-lg border border-rule p-4 text-sm"
        >
          <p className="whitespace-pre-line">
            {loading ? "Thinking…" : result}
          </p>
          {!loading && (
            <button
              onClick={() => {
                setActive("");
                setResult("");
              }}
              className="mt-3 text-xs underline"
            >
              Close
            </button>
          )}
        </div>
      )}
    </section>
  );
}
