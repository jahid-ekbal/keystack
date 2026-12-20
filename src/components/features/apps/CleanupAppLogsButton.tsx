"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { toast } from "@/components/shadcnui/toast";
import { cleanupAppLogsAction } from "@/server/actions/security-toolkit";

export const CleanupAppLogsButton = ({
  appId,
  retentionDays,
}: {
  appId: string;
  retentionDays: number;
}) => {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        const res = await cleanupAppLogsAction(appId);
        if (res.ok) {
          toast.add({
            title: "Retention cleanup complete",
            description: `Removed ${res.deleted} logs older than ${retentionDays} days.`,
          });
          router.refresh();
        }
      }}
    >
      <Trash2 className="size-3.5" />
      <span>Clean Older Than {retentionDays}d</span>
    </Button>
  );
};
