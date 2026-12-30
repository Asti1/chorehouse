"use client";

import { useState } from "react";

export default function AIFeatureButton({
  feature,
  householdId,
  label,
}: {
  feature: string;
  householdId: string;
  label: string;
}) {
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature, householdId }),
    });
    const data = await res.json();
    setResult(data.result ?? data.error);
    setLoading(false);
  }

  return (
    <div className="mt-4 rounded-lg border border-rule bg-white p-5">
      <button
        onClick={handleClick}
        disabled={loading}
        className="rounded-full bg-pine px-3 py-1.5 text-sm text-white disabled:opacity-50"
      >
        {loading ? "Generating..." : label}
      </button>
      {result && <p className="mt-3 whitespace-pre-line text-sm">{result}</p>}
    </div>
  );
}
