import Link from "next/link";
import { BrandMark } from "@/components/shared/BrandMark";
import { PublicHeaderNav } from "@/components/Layout/PublicHeaderNav";
import { getServerSession } from "@/lib/auth/guards";

export const PublicHeader = async () => {
  const session = await getServerSession();
  const dashboardHref =
    session?.user.role === "admin" ? "/admin" : "/dashboard";

  return (
    <header
      className="border-border/80 bg-background/80 sticky top-0 right-0 left-0 z-50 border-b backdrop-blur-xl"
      aria-label="public-header"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link href="/" data-cursor="lock" className="flex shrink-0 items-center">
          <BrandMark size="md" withLabel />
        </Link>

        <PublicHeaderNav
          signedIn={Boolean(session)}
          dashboardHref={dashboardHref}
        />
      </div>
    </header>
  );
};
