import { format, startOfDay, subDays } from "date-fns";
import { Activity, AppWindow, KeyRound, Users } from "lucide-react";
import { BorderBeam } from "@/components/magicui/border-beam";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { ActivityChart } from "@/components/features/dashboard/ActivityChart";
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
    recentLogs,
    logs7d,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.application.count(),
    prisma.license.count(),
    prisma.appSession.count({ where: { expiresAt: { gt: new Date() } } }),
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

  const cards = [
    { label: "Total Users", value: usersCount, icon: Users },
    { label: "Total Apps", value: appsCount, icon: AppWindow },
    { label: "Total Licenses", value: licensesCount, icon: KeyRound },
    { label: "Active Client Sessions", value: activeSessionsCount, icon: Activity },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Platform Overview"
        description="Full-width administration console for user governance, app moderation, and storage retention."
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c, idx) => (
          <Card key={c.label} className="relative overflow-hidden">
            {idx === 0 && <BorderBeam size={64} duration={10} />}
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-muted-foreground text-xs uppercase">
                {c.label}
              </CardTitle>
              <c.icon className="text-primary size-4" />
            </CardHeader>
            <CardContent>
              <div className="font-heading text-3xl font-bold">
                <NumberTicker value={c.value} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
        <ActivityChart
          title="7-Day Platform API Volume"
          description="Aggregated client authentication and licensing traffic across all applications."
          data={chartData}
          label="API Events"
        />

        <Card>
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
  );
};

export default AdminOverviewPage;
