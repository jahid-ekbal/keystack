"use client";

import { RouteErrorFallback } from "@/components/shared/RouteErrorFallback";

const DashboardError = ({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) => {
  return (
    <RouteErrorFallback
      error={error}
      reset={reset}
      title="Dashboard error"
      backHref="/apps"
      backLabel="View Applications"
    />
  );
};

export default DashboardError;
