"use client";

import { QRCodeSVG } from "qrcode.react";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/shadcnui/button";
import { CopyButton } from "./CopyButton";
import { cn } from "@/lib/utils";

interface QrProfileCardProps {
  uid: string;
  profileUrl: string;
  showOpenLink?: boolean;
  className?: string;
}

export const QrProfileCard = ({
  uid,
  profileUrl,
  showOpenLink = false,
  className,
}: QrProfileCardProps) => {
  return (
    <div
      className={cn(
        "vireo-glow-card border-border bg-card/90 flex flex-col items-center gap-4 rounded-2xl border p-5 text-center",
        className,
      )}
    >
      <div className="ring-primary/30 rounded-2xl bg-white p-3 shadow-xs ring-1">
        <QRCodeSVG value={profileUrl} size={144} level="M" includeMargin={false} />
      </div>
      <div className="space-y-1">
        <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-widest">
          Permanent UID
        </p>
        <p className="text-primary font-heading text-xl font-bold tracking-wider">
          {uid}
        </p>
      </div>
      <div className="flex w-full items-center justify-center gap-2">
        <CopyButton
          value={profileUrl}
          label="Copy Link"
          variant="outline"
          size="sm"
        />
        {showOpenLink && (
          <Link
            href={`/u/${uid}` as never}
            target="_blank"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <ExternalLink className="size-3.5" />
            <span>Open</span>
          </Link>
        )}
      </div>
    </div>
  );
};
