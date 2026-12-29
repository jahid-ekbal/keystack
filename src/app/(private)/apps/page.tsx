import Link from "next/link";
import { AppWindow, ArrowRight, KeyRound, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Badge } from "@/components/shadcnui/badge";
import { buttonVariants } from "@/components/shadcnui/button";
import { CreateAppButton } from "@/components/shared/CreateAppButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { requireSession } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { formatDateShort } from "@/lib/utils/formatDate";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Applications | KeyStack",
};

const AppsListPage = async () => {
  const session = await requireSession();
  const apps = await prisma.application.findMany({
    where: { ownerId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { licenses: true, endUsers: true, protectedFiles: true },
      },
    },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Applications"
        description="Manage your software licensing applications, credentials, and enabled security modules."
        actions={<CreateAppButton className="hidden md:inline-flex" />}
      />

      {apps.length === 0 ? (
        <EmptyState
          icon={<AppWindow className="size-6" />}
          title="No applications created"
          description="Launch the Create Application wizard to generate your App Name, Owner ID, 64-char Secret Key, and optional modules."
          action={<CreateAppButton size="default" />}
        />
      ) : (
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {apps.map((app, idx) => {
            const toggles = [
              app.ed25519Enabled && "Ed25519",
              app.offlineLicEnabled && "Offline .lic",
              app.multiDeviceEnabled && "Multi-Seat",
              app.binaryHashCheckEnabled && "SHA-256",
              app.featureFlagsEnabled && "Flags",
              app.outboundWebhooksEnabled && "Webhooks",
            ].filter(Boolean) as string[];

            return (
              <Card
                key={app.id}
                className={`flex h-full flex-col justify-between rounded-2xl transition-colors hover:border-primary/40 ${
                  idx % 2 === 1 ? "vireo-glow-amber" : "vireo-glow-card"
                }`}
              >
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-lg">{app.name}</CardTitle>
                      <CardDescription className="font-mono text-xs">
                        v{app.version} / Owner {app.ownerUid}
                      </CardDescription>
                    </div>
                    <StatusBadge status={app.paused ? "paused" : "active"} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-muted-foreground grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <KeyRound className="text-primary size-3.5" />
                      <span>{app._count.licenses} licenses</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="text-primary size-3.5" />
                      <span>{app._count.endUsers} users</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {toggles.length === 0 ? (
                      <Badge variant="outline" className="text-[11px]">
                        Core Only
                      </Badge>
                    ) : (
                      toggles.map((t) => (
                        <Badge key={t} variant="secondary" className="text-[11px]">
                          <ShieldCheck className="text-primary mr-1 size-3" />
                          {t}
                        </Badge>
                      ))
                    )}
                  </div>
                  <div className="border-border flex items-center justify-between border-t pt-3">
                    <span className="text-muted-foreground text-[11px]">
                      Created {formatDateShort(app.createdAt)}
                    </span>
                    <Link
                      href={`/apps/${app.id}` as never}
                      data-cursor="lock"
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                    >
                      <span>Manage</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AppsListPage;
