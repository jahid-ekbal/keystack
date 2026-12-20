"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/shadcnui/button";
import { Card, CardContent } from "@/components/shadcnui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDateShort } from "@/lib/utils/formatDate";
import { adminDeleteAppAction } from "@/server/actions/admin";

interface AdminAppsClientProps {
  apps: Array<{
    id: string;
    name: string;
    ownerUid: string;
    ownerEmail: string;
    ownerBanned: boolean;
    version: string;
    paused: boolean;
    licensesCount: number;
    endUsersCount: number;
    createdAt: string;
  }>;
}

export const AdminAppsClient = ({ apps }: AdminAppsClientProps) => {
  const router = useRouter();

  return (
    <Card>
      <CardContent className="overflow-x-auto pt-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Application</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Licenses / End Users</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Moderation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {apps.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
                  No applications created on this instance yet.
                </TableCell>
              </TableRow>
            ) : (
              apps.map((app) => (
                <TableRow key={app.id}>
                  <TableCell>
                    <p className="font-medium">{app.name}</p>
                    <p className="text-muted-foreground font-mono text-[11px]">v{app.version}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-xs">{app.ownerEmail}</p>
                    <p className="text-muted-foreground font-mono text-[11px]">
                      UID {app.ownerUid} {app.ownerBanned ? "· BANNED" : ""}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {app.licensesCount} keys · {app.endUsersCount} users
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={app.paused ? "paused" : "active"} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatDateShort(app.createdAt)}
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Link
                      href={`/apps/${app.id}` as never}
                      className={buttonVariants({ variant: "outline", size: "xs" })}
                    >
                      Inspect
                    </Link>
                    <ConfirmDialog
                      trigger={
                        <Button type="button" variant="destructive" size="xs">
                          <Trash2 className="size-3" />
                          <span>Delete</span>
                        </Button>
                      }
                      title={`Delete "${app.name}" for moderation?`}
                      description="If this application violates policy (e.g., cheats, spam, or abuse), deleting it permanently removes all associated keys, end-users, and sessions."
                      confirmLabel="Delete App"
                      destructive
                      onConfirm={async () => {
                        const res = await adminDeleteAppAction(app.id, "Admin moderation");
                        if (res.ok) {
                          toast.add({ title: "Application deleted", description: `${app.name} removed.` });
                          router.refresh();
                        }
                      }}
                    />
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
