"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatRelative } from "@/lib/utils/formatDate";
import {
  revokeAllAppSessionsAction,
  revokeAppSessionAction,
} from "@/server/actions/licensing";

interface SessionsClientProps {
  appId: string;
  sessions: Array<{
    id: string;
    username: string | null;
    ip: string | null;
    hwid: string | null;
    version: string | null;
    validated: boolean;
    lastHeartbeatAt: string;
    expiresAt: string;
  }>;
}

export const SessionsClient = ({ appId, sessions }: SessionsClientProps) => {
  const router = useRouter();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Active Sessions ({sessions.length})</CardTitle>
        {sessions.length > 0 && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={async () => {
              const res = await revokeAllAppSessionsAction(appId);
              if (res.ok) {
                toast.add({
                  title: "Sessions revoked",
                  description: `Terminated ${res.deleted} active sessions.`,
                });
                router.refresh();
              }
            }}
          >
            Revoke All
          </Button>
        )}
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>IP / HWID</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Last Heartbeat</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
                  No active client sessions.
                </TableCell>
              </TableRow>
            ) : (
              sessions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs">{s.username || "Uninitialized"}</TableCell>
                  <TableCell className="font-mono text-[11px]">
                    {s.ip || "—"} · {s.hwid ? s.hwid.slice(0, 12) : "—"}
                  </TableCell>
                  <TableCell className="text-xs">{s.version || "—"}</TableCell>
                  <TableCell>
                    <StatusBadge
                      status={s.validated ? "active" : "unused"}
                      label={s.validated ? "Authenticated" : "Init"}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatRelative(s.lastHeartbeatAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      onClick={async () => {
                        await revokeAppSessionAction(appId, s.id);
                        router.refresh();
                      }}
                    >
                      Revoke
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
