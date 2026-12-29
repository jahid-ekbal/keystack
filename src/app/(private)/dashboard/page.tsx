import { subDays, format, startOfDay } from "date-fns";
import Link from "next/link";
import { Activity, AppWindow, ArrowUpRight, KeyRound, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { CreateAppButton } from "@/components/shared/CreateAppButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { VireoStatCard } from "@/components/shared/VireoStatCard";
import { ActivityChart } from "@/components/features/dashboard/ActivityChart";
import { LicenseDonutRing } from "@/components/features/dashboard/LicenseDonutRing";
import { requireSession } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { formatRelative } from "@/lib/utils/formatDate";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard | KeyStack",
};

const DashboardPage = async () => {
  const session = await requireSession();
  const userId = session.user.id;
  const uid = (session.user as { uid?: string }).uid ?? "";

  const apps = await prisma.application.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { licenses: true, endUsers: true, appSessions: true },
      },
    },
  });

  const appIds = apps.map((a) => a.id);
  const since = startOfDay(subDays(new Date(), 6));

  const [
    activeSessions,
    recentLogs,
    logs7d,
    unusedLicenses,
    usedLicenses,
    pausedLicenses,
    expiredLicenses,
  ] = appIds.length
    ? await Promise.all([
        prisma.appSession.count({
          where: { appId: { in: appIds }, expiresAt: { gt: new Date() } },
        }),
        prisma.appAuditLog.findMany({
          where: { appId: { in: appIds } },
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { app: { select: { name: true } } },
        }),
        prisma.appAuditLog.findMany({
          where: { appId: { in: appIds }, createdAt: { gte: since } },
          select: { createdAt: true },
        }),
        prisma.license.count({ where: { appId: { in: appIds }, status: "unused" } }),
        prisma.license.count({ where: { appId: { in: appIds }, status: "used" } }),
        prisma.license.count({ where: { appId: { in: appIds }, status: "paused" } }),
        prisma.license.count({ where: { appId: { in: appIds }, status: "expired" } }),
      ])
    : [0, [], [], 0, 0, 0, 0];

  const totalLicenses = apps.reduce((sum, a) => sum + a._count.licenses, 0);
  const totalEndUsers = apps.reduce((sum, a) => sum + a._count.endUsers, 0);

  const buckets = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    buckets.set(format(subDays(new Date(), i), "MMM d"), 0);
  }
  for (const log of logs7d) {
    const key = format(log.createdAt, "MMM d");
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  const chartData = Array.from(buckets.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={`Welcome, ${session.user.name}`}
        description={`Owner UID: ${uid}. Manage your applications, licenses, and client telemetry.`}
        actions={apps.length > 0 ? <CreateAppButton className="hidden md:inline-flex" /> : undefined}
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <VireoStatCard
          label="Applications"
          value={apps.length}
          badgeText="ACTIVE"
          icon={AppWindow}
          beam
        />
        <VireoStatCard
          label="Total Licenses"
          value={totalLicenses}
          badgeText={`${usedLicenses} BOUND`}
          icon={KeyRound}
          tone="amber"
        />
        <VireoStatCard
          label="End Users"
          value={totalEndUsers}
          badgeText="HWID"
          icon={Users}
        />
        <VireoStatCard
          label="Active Sessions"
          value={activeSessions}
          badgeText="LIVE"
          icon={Activity}
          tone="amber"
        />
      </div>

      {apps.length === 0 ? (
        <EmptyState
          icon={<AppWindow className="size-6" />}
          title="No applications yet"
          description="Create your first KeyStack application to generate App Name, Owner ID, Secret Key, and versioned /api/1.3 endpoints."
          action={<CreateAppButton label="Create First Application" size="default" />}
        />
      ) : (
        <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
          <ActivityChart
            title="7-Day API Activity"
            description="Recorded authentication, license, and client telemetry events across your apps."
            data={chartData}
            label="Events"
          />

          <div className="space-y-6">
            <LicenseDonutRing
              title="License Allocation"
              description="Current key states across your applications."
              centerValue={totalLicenses}
              centerLabel="Keys"
              segments={[
                { label: "Bound / Used", count: usedLicenses, color: "#D4EF65" },
                { label: "Unused", count: unusedLicenses, color: "#91A83B" },
                { label: "Paused", count: pausedLicenses, color: "#F5B83D" },
                { label: "Expired", count: expiredLicenses, color: "#434E33" },
              ]}
            />

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-base">Recent Events</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentLogs.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No API events recorded yet.
                  </p>
                ) : (
                  recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="border-border flex items-center justify-between gap-2 border-b pb-2.5 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-medium">
                          {log.event}
                        </p>
                        <p className="text-muted-foreground truncate text-[11px]">
                          {log.app.name} / {log.ip || "local"}
                        </p>
                      </div>
                      <span className="text-muted-foreground shrink-0 text-[11px]">
                        {formatRelative(log.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {apps.length > 0 && (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">Your Application Assets</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {apps.slice(0, 8).map((app, idx) => (
              <Link
                key={app.id}
                href={`/apps/${app.id}` as never}
                data-cursor="lock"
                className={`border-border hover:border-primary/45 bg-background/60 flex h-full flex-col justify-between gap-5 rounded-2xl border p-5 transition-all ${
                  idx % 2 === 1 ? "vireo-glow-amber" : "vireo-glow-card"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-heading truncate text-base font-bold">
                      {app.name}
                    </p>
                    <p className="text-muted-foreground font-mono text-[11px]">
                      v{app.version}
                    </p>
                  </div>
                  <StatusBadge status={app.paused ? "paused" : "active"} />
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <div className="font-heading text-2xl font-bold tabular-nums">
                      {app._count.licenses}
                    </div>
                    <p className="text-muted-foreground font-mono text-[10px] uppercase">
                      {app._count.endUsers} users
                    </p>
                  </div>
                  <ArrowUpRight className="text-primary size-4" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DashboardPage;
