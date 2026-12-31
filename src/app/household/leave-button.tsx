"use client";

import { useTransition } from "react";
import { leaveHousehold } from "@/lib/actions/household";

export default function LeaveButton({ householdId }: { householdId: string }) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (
      !confirm(
        "Leave this household? Any chores assigned to you will become unassigned.",
      )
    ) {
      return;
    }
    startTransition(() => {
      leaveHousehold(householdId);
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className="mt-4 text-sm text-red-600 disabled:opacity-50"
    >
      {isPending ? "Leaving..." : "Leave household"}
    </button>
  );
}
