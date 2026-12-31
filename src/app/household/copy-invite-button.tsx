"use client";

import { useState } from "react";

export default function CopyInviteButton({
  inviteCode,
}: {
  inviteCode: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button onClick={handleCopy} className="text-xs text-pine underline">
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
