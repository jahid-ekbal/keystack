export const FullWidthPageSkeleton = ({
  cards = 4,
}: {
  cards?: number;
}) => {
  return (
    <div className="w-full space-y-6">
      <div className="border-border flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="bg-muted relative h-7 w-52 overflow-hidden rounded-lg">
            <div className="tactical-scan-bar absolute inset-0" />
          </div>
          <div className="bg-muted h-4 w-80 max-w-full animate-pulse rounded-md" />
        </div>
        <div className="bg-muted h-9 w-36 animate-pulse rounded-full" />
      </div>

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="border-border bg-card relative h-32 overflow-hidden rounded-2xl border p-5"
          >
            <div className="tactical-scan-bar absolute inset-0" />
            <div className="bg-muted h-3.5 w-24 rounded" />
            <div className="bg-muted mt-4 h-8 w-16 rounded" />
          </div>
        ))}
      </div>

      <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="border-border bg-card relative h-80 overflow-hidden rounded-2xl border p-6">
          <div className="tactical-scan-bar absolute inset-0" />
        </div>
        <div className="border-border bg-card relative h-80 overflow-hidden rounded-2xl border p-6">
          <div className="tactical-scan-bar absolute inset-0" />
        </div>
      </div>
    </div>
  );
};

export const HeroPageSkeleton = () => {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-6xl flex-col items-center justify-center gap-8 px-6 py-16">
      <div className="bg-muted h-7 w-72 animate-pulse rounded-full" />
      <div className="bg-muted relative h-16 w-full max-w-3xl overflow-hidden rounded-2xl">
        <div className="tactical-scan-bar absolute inset-0" />
      </div>
      <div className="bg-muted h-12 w-full max-w-xl animate-pulse rounded-xl" />
      <div className="flex gap-3">
        <div className="bg-muted h-11 w-40 animate-pulse rounded-full" />
        <div className="bg-muted h-11 w-44 animate-pulse rounded-full" />
      </div>
      <div className="border-border bg-card relative mt-6 h-36 w-full max-w-4xl overflow-hidden rounded-2xl border">
        <div className="tactical-scan-bar absolute inset-0" />
      </div>
    </div>
  );
};

export const CenteredCardSkeleton = () => {
  return (
    <div className="flex min-h-[calc(100dvh-9rem)] items-center justify-center px-6 py-12">
      <div className="border-border bg-card relative w-full max-w-md space-y-5 overflow-hidden rounded-2xl border p-8">
        <div className="tactical-scan-bar absolute inset-0" />
        <div className="bg-muted mx-auto size-11 rounded-xl" />
        <div className="bg-muted mx-auto h-6 w-48 rounded-lg" />
        <div className="space-y-3 pt-2">
          <div className="bg-muted h-10 w-full rounded-xl" />
          <div className="bg-muted h-10 w-full rounded-xl" />
          <div className="bg-muted h-10 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
};

export const DocsPageSkeleton = () => {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <div className="border-border space-y-2 border-b pb-5">
        <div className="bg-muted h-8 w-64 animate-pulse rounded-lg" />
        <div className="bg-muted h-4 w-96 max-w-full animate-pulse rounded" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <div className="border-border bg-card relative h-[480px] overflow-hidden rounded-2xl border p-4">
          <div className="tactical-scan-bar absolute inset-0" />
        </div>
        <div className="border-border bg-card relative h-[480px] overflow-hidden rounded-2xl border p-6">
          <div className="tactical-scan-bar absolute inset-0" />
        </div>
      </div>
    </div>
  );
};

export const AppsGridSkeleton = () => {
  return (
    <div className="w-full space-y-6">
      <div className="border-border flex items-center justify-between border-b pb-5">
        <div className="space-y-2">
          <div className="bg-muted h-7 w-44 animate-pulse rounded-lg" />
          <div className="bg-muted h-4 w-72 animate-pulse rounded" />
        </div>
        <div className="bg-muted hidden h-9 w-36 animate-pulse rounded-full md:block" />
      </div>
      <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="border-border bg-card relative h-52 overflow-hidden rounded-2xl border p-5"
          >
            <div className="tactical-scan-bar absolute inset-0" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const FormConsoleSkeleton = () => {
  return (
    <div className="w-full space-y-6">
      <div className="border-border space-y-2 border-b pb-5">
        <div className="bg-muted h-7 w-56 animate-pulse rounded-lg" />
        <div className="bg-muted h-4 w-80 max-w-full animate-pulse rounded" />
      </div>
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border-border bg-card relative h-80 overflow-hidden rounded-2xl border p-6">
          <div className="tactical-scan-bar absolute inset-0" />
        </div>
        <div className="border-border bg-card relative h-80 overflow-hidden rounded-2xl border p-6">
          <div className="tactical-scan-bar absolute inset-0" />
        </div>
      </div>
    </div>
  );
};

export const TableConsoleSkeleton = () => {
  return (
    <div className="w-full space-y-6">
      <div className="border-border space-y-2 border-b pb-5">
        <div className="bg-muted h-7 w-48 animate-pulse rounded-lg" />
        <div className="bg-muted h-4 w-80 max-w-full animate-pulse rounded" />
      </div>
      <div className="border-border bg-card relative h-[420px] overflow-hidden rounded-2xl border p-5">
        <div className="tactical-scan-bar absolute inset-0" />
      </div>
    </div>
  );
};
