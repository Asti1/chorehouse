"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markNotificationRead } from "@/lib/actions/notification";

type Notification = {
  id: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

export default function MarkReadLink({
  notification,
}: {
  notification: Notification;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    startTransition(async () => {
      await markNotificationRead(notification.id);
      if (notification.link) {
        router.push(notification.link);
      }
      router.refresh();
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className={`flex w-full items-center justify-between py-3 text-left text-sm ${
        notification.read ? "text-ink/50" : "font-medium"
      }`}
    >
      <span>{notification.message}</span>
      <span className="text-xs text-ink/40">
        {new Date(notification.created_at).toLocaleDateString()}
      </span>
    </button>
  );
}
