"use client";

import { RouteErrorFallback } from "@/components/shared/RouteErrorFallback";

const AdminError = ({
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
      title="Admin panel error"
      backHref="/admin"
      backLabel="Back to Admin Overview"
    />
  );
};

export default AdminError;
