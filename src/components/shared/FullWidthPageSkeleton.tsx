export const FullWidthPageSkeleton = ({
  cards = 4,
}: {
  cards?: number;
}) => {
  return (
    <div className="w-full space-y-6">
      <div className="border-border flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="bg-muted h-7 w-52 animate-pulse rounded-md" />
          <div className="bg-muted h-4 w-80 max-w-full animate-pulse rounded-md" />
        </div>
        <div className="bg-muted h-9 w-36 animate-pulse rounded-md" />
      </div>

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="border-border bg-card h-28 animate-pulse rounded-xl border p-5"
          >
            <div className="bg-muted h-4 w-24 rounded" />
            <div className="bg-muted mt-4 h-8 w-16 rounded" />
          </div>
        ))}
      </div>

      <div className="border-border bg-card h-72 w-full animate-pulse rounded-xl border p-6" />
    </div>
  );
};
