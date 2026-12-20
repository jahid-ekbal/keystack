"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { toast } from "@/components/shadcnui/toast";
import { adminRunCleanupAction } from "@/server/actions/admin";

export const AdminCleanupButton = () => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const res = await adminRunCleanupAction();
          if (res.ok) {
            toast.add({
              title: "Cleanup complete",
              description: `Removed ${res.total} expired logs, nonces, buckets, and sessions.`,
            });
            router.refresh();
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
      <span>Run Retention Cleanup</span>
    </Button>
  );
};
