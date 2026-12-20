"use client";

import { useEffect } from "react";
import { useAppStore } from "@/stores/useAppStore";
import type { ActiveAppSummary } from "@/lib/types";

export const AppStoreSync = ({ app }: { app: ActiveAppSummary }) => {
  const setActiveApp = useAppStore((s) => s.setActiveApp);

  useEffect(() => {
    setActiveApp(app);
  }, [app, setActiveApp]);

  return null;
};
