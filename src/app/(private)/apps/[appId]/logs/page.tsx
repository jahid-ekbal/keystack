import { format, startOfDay, subDays } from "date-fns";
import { notFound } from "next/navigation";
import { Card, CardContent } from "@/components/shadcnui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { PageHeader } from "@/components/shared/PageHeader";
import { ActivityChart } from "@/components/features/dashboard/ActivityChart";
import { CleanupAppLogsButton } from "@/components/features/apps/CleanupAppLogsButton";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { formatLogTimestamp } from "@/lib/utils/formatDate";

export const dynamic = "force-dynamic";

const AppLogsPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const since = startOfDay(subDays(new Date(), 6));
  const [logs, chartLogs] = await Promise.all([
    prisma.appAuditLog.findMany({
      where: { appId },
      orderBy: { createdAt: "desc" },
      take: 150,
      include: { endUser: { select: { username: true } } },
    }),
    prisma.appAuditLog.findMany({
      where: { appId, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  const buckets = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    buckets.set(format(subDays(new Date(), i), "MMM d"), 0);
  }
  for (const row of chartLogs) {
    const key = format(row.createdAt, "MMM d");
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  const chartData = Array.from(buckets.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Audit Logs & Telemetry"
        description={`Retention policy: ${access.app.logRetentionDays} days (optimized for Neon Free Tier).`}
        actions={
          <CleanupAppLogsButton
            appId={appId}
            retentionDays={access.app.logRetentionDays}
          />
        }
      />

      <ActivityChart
        title="7-Day Event Volume"
        description="Logins, license activations, rejections, and client telemetry."
        data={chartData}
      />

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>User</TableHead>
                <TableHead>IP / HWID</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground py-8 text-center text-sm">
                    No audit logs recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-muted-foreground whitespace-nowrap font-mono text-[11px]">
                      {formatLogTimestamp(log.createdAt)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.event}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {log.endUser?.username || "—"}
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {log.ip || "—"} {log.hwid ? `· ${log.hwid.slice(0, 10)}` : ""}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate font-mono text-[11px]">
                      {log.metadata ? JSON.stringify(log.metadata) : "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default AppLogsPage;
