import { subDays, format, startOfDay } from "date-fns";
import Link from "next/link";
import { Activity, AppWindow, KeyRound, Users } from "lucide-react";
import { BorderBeam } from "@/components/magicui/border-beam";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { CreateAppButton } from "@/components/shared/CreateAppButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ActivityChart } from "@/components/features/dashboard/ActivityChart";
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

  const [activeSessions, recentLogs, logs7d] = appIds.length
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
      ])
    : [0, [], []];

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

  const stats = [
    { label: "Applications", value: apps.length, icon: AppWindow },
    { label: "Total Licenses", value: totalLicenses, icon: KeyRound },
    { label: "End Users", value: totalEndUsers, icon: Users },
    { label: "Active Sessions", value: activeSessions, icon: Activity },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={`Welcome, ${session.user.name}`}
        description={`Owner UID: ${uid}. Manage your applications, licenses, and client telemetry.`}
        actions={apps.length > 0 ? <CreateAppButton /> : undefined}
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, idx) => (
          <Card key={stat.label} className="relative overflow-hidden">
            {idx === 0 && <BorderBeam size={64} duration={10} />}
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                {stat.label}
              </CardTitle>
              <stat.icon className="text-primary size-4" />
            </CardHeader>
            <CardContent>
              <div className="font-heading text-3xl font-bold">
                <NumberTicker value={stat.value} />
              </div>
            </CardContent>
          </Card>
        ))}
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

          <Card>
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
                        {log.app.name} · {log.ip || "local"}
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
      )}

      {apps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Applications</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {apps.slice(0, 6).map((app) => (
              <Link
                key={app.id}
                href={`/apps/${app.id}` as never}
                className="border-border hover:border-primary/40 bg-muted/20 flex items-center justify-between rounded-xl border p-4 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-medium">{app.name}</p>
                  <p className="text-muted-foreground font-mono text-xs">
                    v{app.version} · {app._count.licenses} keys · {app._count.endUsers} users
                  </p>
                </div>
                <StatusBadge status={app.paused ? "paused" : "active"} />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DashboardPage;
