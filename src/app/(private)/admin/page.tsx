import { format, startOfDay, subDays } from "date-fns";
import { Activity, AppWindow, KeyRound, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { VireoStatCard } from "@/components/shared/VireoStatCard";
import { ActivityChart } from "@/components/features/dashboard/ActivityChart";
import { LicenseDonutRing } from "@/components/features/dashboard/LicenseDonutRing";
import { requireAdmin } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { formatRelative } from "@/lib/utils/formatDate";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Overview | KeyStack",
};

const AdminOverviewPage = async () => {
  await requireAdmin();
  const since = startOfDay(subDays(new Date(), 6));

  const [
    usersCount,
    appsCount,
    licensesCount,
    activeSessionsCount,
    unusedCount,
    usedCount,
    pausedCount,
    expiredCount,
    recentLogs,
    logs7d,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.application.count(),
    prisma.license.count(),
    prisma.appSession.count({ where: { expiresAt: { gt: new Date() } } }),
    prisma.license.count({ where: { status: "unused" } }),
    prisma.license.count({ where: { status: "used" } }),
    prisma.license.count({ where: { status: "paused" } }),
    prisma.license.count({ where: { status: "expired" } }),
    prisma.platformAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { email: true, uid: true } } },
    }),
    prisma.appAuditLog.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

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
        title="Platform Overview"
        description="Full-width administration console for user governance, app moderation, and storage retention."
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <VireoStatCard label="Total Users" value={usersCount} badgeText="ACCOUNTS" icon={Users} beam />
        <VireoStatCard label="Total Apps" value={appsCount} badgeText="TENANTS" icon={AppWindow} tone="amber" />
        <VireoStatCard label="Total Licenses" value={licensesCount} badgeText="GLOBAL" icon={KeyRound} />
        <VireoStatCard label="Active Sessions" value={activeSessionsCount} badgeText="LIVE" icon={Activity} tone="amber" />
      </div>

      <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
        <ActivityChart
          title="7-Day Platform API Volume"
          description="Aggregated client authentication and licensing traffic across all applications."
          data={chartData}
          label="API Events"
        />

        <div className="space-y-6">
          <LicenseDonutRing
            title="Global License State"
            description="Distribution across all hosted applications."
            centerValue={licensesCount}
            centerLabel="Keys"
            segments={[
              { label: "Bound / Used", count: usedCount, color: "#D4EF65" },
              { label: "Unused", count: unusedCount, color: "#91A83B" },
              { label: "Paused", count: pausedCount, color: "#F5B83D" },
              { label: "Expired", count: expiredCount, color: "#434E33" },
            ]}
          />

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Recent Admin & Platform Events</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentLogs.length === 0 ? (
                <p className="text-muted-foreground text-sm">No platform events yet.</p>
              ) : (
                recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="border-border flex items-center justify-between gap-2 border-b pb-2.5 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-medium">{log.action}</p>
                      <p className="text-muted-foreground truncate text-[11px]">
                        {log.actor?.email || "system"}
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
    </div>
  );
};

export default AdminOverviewPage;
