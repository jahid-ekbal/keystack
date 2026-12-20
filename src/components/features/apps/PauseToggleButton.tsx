"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pause, Play } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { toast } from "@/components/shadcnui/toast";
import { toggleAppPauseAction } from "@/server/actions/apps";

export const PauseToggleButton = ({
  appId,
  paused,
}: {
  appId: string;
  paused: boolean;
}) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleToggle = async () => {
    setBusy(true);
    try {
      const res = await toggleAppPauseAction(appId, !paused);
      if (!res.ok) {
        toast.add({ title: "Error", description: res.error });
        return;
      }
      toast.add({
        title: !paused ? "Application paused" : "Application resumed",
        description: !paused
          ? "Client /api/1.3 logins are temporarily blocked."
          : "Client access restored.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      variant={paused ? "default" : "outline"}
      disabled={busy}
      onClick={handleToggle}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : paused ? (
        <Play className="size-4" />
      ) : (
        <Pause className="size-4" />
      )}
      <span>{paused ? "Resume App" : "Pause App"}</span>
    </Button>
  );
};
