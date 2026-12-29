"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Input } from "@/components/shadcnui/input";
import { Switch } from "@/components/shadcnui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  deleteFeatureFlagAction,
  toggleFeatureFlagAction,
  upsertFeatureFlagAction,
} from "@/server/actions/security-toolkit";

interface FeatureFlagsClientProps {
  appId: string;
  featureFlagsEnabled: boolean;
  flags: Array<{
    id: string;
    key: string;
    enabled: boolean;
    killSwitch: boolean;
    description: string | null;
    minVersion: string | null;
    payloadJson: string | null;
  }>;
}

export const FeatureFlagsClient = ({
  appId,
  featureFlagsEnabled,
  flags,
}: FeatureFlagsClientProps) => {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [minVersion, setMinVersion] = useState("");
  const [payloadJson, setPayloadJson] = useState("");

  return (
    <div className="space-y-6">
      {!featureFlagsEnabled && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="p-4 text-xs">
            Remote Feature Flags are currently disabled for this app. Enable the toggle in App Settings for clients to fetch flags via POST /api/1.3/flags.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add / Update Feature Flag</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr_140px_auto]">
            <Input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="beta_renderer"
              className="font-mono"
            />
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
            />
            <Input
              value={minVersion}
              onChange={(e) => setMinVersion(e.target.value)}
              placeholder="Min ver (opt)"
            />
            <Button
              type="button"
              onClick={async () => {
                const res = await upsertFeatureFlagAction(appId, {
                  key,
                  enabled: true,
                  killSwitch: false,
                  description,
                  minVersion,
                  payloadJson,
                });
                if (!res.ok) {
                  toast.add({ title: "Error", description: res.error });
                  return;
                }
                setKey("");
                setDescription("");
                setMinVersion("");
                setPayloadJson("");
                toast.add({ title: "Feature flag saved" });
                router.refresh();
              }}
            >
              Save Flag
            </Button>
          </div>
          <Input
            value={payloadJson}
            onChange={(e) => setPayloadJson(e.target.value)}
            placeholder='Optional JSON payload (e.g. {"rollout": 50})'
            className="font-mono text-xs"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Enabled</TableHead>
                <TableHead>Kill-Switch</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flags.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground py-6 text-center text-sm">
                    No feature flags configured.
                  </TableCell>
                </TableRow>
              ) : (
                flags.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>
                      <code className="font-mono text-xs">{f.key}</code>
                      {f.description && (
                        <p className="text-muted-foreground text-[11px]">{f.description}</p>
                      )}
                      {f.payloadJson && (
                        <p className="text-muted-foreground max-w-xs truncate font-mono text-[11px]">
                          {f.payloadJson}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={f.killSwitch ? "banned" : f.enabled ? "enabled" : "disabled"}
                        label={f.killSwitch ? "Killed" : f.enabled ? "Enabled" : "Off"}
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={f.enabled}
                        onCheckedChange={async (checked) => {
                          await toggleFeatureFlagAction(appId, f.id, "enabled", checked);
                          router.refresh();
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={f.killSwitch}
                        onCheckedChange={async (checked) => {
                          await toggleFeatureFlagAction(appId, f.id, "killSwitch", checked);
                          router.refresh();
                        }}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="destructive"
                        onClick={async () => {
                          await deleteFeatureFlagAction(appId, f.id);
                          router.refresh();
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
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
