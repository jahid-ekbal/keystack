import type { LayoutProps } from "@/lib/types";
import { PublicHeader } from "@/components/Layout/PublicHeader";
import { PublicFooter } from "@/components/Layout/PublicFooter";

const PublicLayout = ({ children }: LayoutProps) => {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
};

export default PublicLayout;
