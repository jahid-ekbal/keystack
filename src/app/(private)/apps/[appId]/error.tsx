"use client";

import { RouteErrorFallback } from "@/components/shared/RouteErrorFallback";

const AppError = ({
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
      title="Application error"
      backHref="/apps"
      backLabel="Back to Applications"
    />
  );
};

export default AppError;
