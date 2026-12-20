import { Card, CardContent } from "@/components/shadcnui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { PageHeader } from "@/components/shared/PageHeader";
import { AdminCleanupButton } from "@/components/features/admin/AdminCleanupButton";
import { requireAdmin } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { formatLogTimestamp } from "@/lib/utils/formatDate";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Platform Audit Logs | KeyStack",
};

const AdminAuditLogsPage = async () => {
  await requireAdmin();
  const logs = await prisma.platformAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { email: true, uid: true } } },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Platform Audit Logs"
        description="Track administrative actions, user governance, app moderation, and storage cleanups."
        actions={<AdminCleanupButton />}
      />

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Metadata</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground py-8 text-center text-sm">
                    No platform audit events recorded.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-muted-foreground whitespace-nowrap font-mono text-[11px]">
                      {formatLogTimestamp(log.createdAt)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.actor ? `${log.actor.email} (${log.actor.uid})` : "system"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.action}</TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {log.targetType ? `${log.targetType}:${log.targetId?.slice(0, 10) ?? ""}` : "—"}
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

export default AdminAuditLogsPage;
