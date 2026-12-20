"use client";

import { RouteErrorFallback } from "@/components/shared/RouteErrorFallback";

const PrivateError = ({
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
      title="Workspace error"
      backHref="/dashboard"
      backLabel="Back to Dashboard"
    />
  );
};

export default PrivateError;
