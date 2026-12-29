"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Checkbox } from "@/components/shadcnui/checkbox";
import { Input } from "@/components/shadcnui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcnui/select";
import { Switch } from "@/components/shadcnui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcnui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { SecretField } from "@/components/shared/SecretField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { OUTBOUND_WEBHOOK_EVENTS } from "@/lib/types";
import { formatRelative } from "@/lib/utils/formatDate";
import {
  createOutboundWebhookAction,
  createProxyWebhookAction,
  deleteOutboundWebhookAction,
  deleteProxyWebhookAction,
  toggleOutboundWebhookAction,
} from "@/server/actions/security-toolkit";

interface WebhooksClientProps {
  appId: string;
  outboundEnabled: boolean;
  proxyHooks: Array<{
    id: string;
    name: string;
    method: string;
    authenticatedOnly: boolean;
  }>;
  outboundHooks: Array<{
    id: string;
    name: string;
    events: string[];
    active: boolean;
    maxRetries: number;
  }>;
  deliveries: Array<{
    id: string;
    webhookName: string;
    event: string;
    statusCode: number | null;
    attempts: number;
    success: boolean;
    error: string | null;
    createdAt: string;
  }>;
}

const HTTP_METHODS: Record<"GET" | "POST" | "PUT" | "PATCH" | "DELETE", string> = {
  POST: "POST",
  GET: "GET",
  PUT: "PUT",
  PATCH: "PATCH",
  DELETE: "DELETE",
};

export const WebhooksClient = ({
  appId,
  outboundEnabled,
  proxyHooks,
  outboundHooks,
  deliveries,
}: WebhooksClientProps) => {
  const router = useRouter();
  const [pName, setPName] = useState("");
  const [pUrl, setPUrl] = useState("");
  const [pMethod, setPMethod] = useState<"GET" | "POST" | "PUT" | "PATCH" | "DELETE">("POST");
  const [pHeadersJson, setPHeadersJson] = useState("");
  const [pAuthOnly, setPAuthOnly] = useState(true);

  const [oName, setOName] = useState("");
  const [oUrl, setOUrl] = useState("");
  const [oEvents, setOEvents] = useState<string[]>(["license.activated", "hwid.mismatch"]);
  const [lastSecret, setLastSecret] = useState<string | null>(null);

  const toggleEvent = (ev: string) => {
    setOEvents((prev) =>
      prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev],
    );
  };

  return (
    <Tabs defaultValue="proxy" className="w-full space-y-6">
      <TabsList>
        <TabsTrigger value="proxy">Proxy Webhooks ({proxyHooks.length})</TabsTrigger>
        <TabsTrigger value="outbound">Outbound Events ({outboundHooks.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="proxy" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Server-Side Proxy Webhook</CardTitle>
            <CardDescription>
              Destination URLs are encrypted with AES-256-GCM so client binaries never see Discord or API secrets.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[180px_110px_1fr_auto]">
              <Input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="discord-alert" className="font-mono" />
              <Select
                items={HTTP_METHODS}
                value={pMethod}
                onValueChange={(val) => {
                  if (val === "GET" || val === "POST" || val === "PUT" || val === "PATCH" || val === "DELETE") {
                    setPMethod(val);
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(HTTP_METHODS).map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input value={pUrl} onChange={(e) => setPUrl(e.target.value)} placeholder="https://discord.com/api/webhooks/..." />
              <Button
                type="button"
                onClick={async () => {
                  const res = await createProxyWebhookAction(appId, {
                    name: pName,
                    url: pUrl,
                    method: pMethod,
                    defaultHeadersJson: pHeadersJson,
                    authenticatedOnly: pAuthOnly,
                  });
                  if (!res.ok) {
                    toast.add({ title: "Error", description: res.error });
                    return;
                  }
                  setPName("");
                  setPUrl("");
                  setPHeadersJson("");
                  toast.add({ title: "Proxy webhook saved" });
                  router.refresh();
                }}
              >
                Save
              </Button>
            </div>
            <Input
              value={pHeadersJson}
              onChange={(e) => setPHeadersJson(e.target.value)}
              placeholder='Optional default headers JSON (e.g. {"Authorization":"Bearer ..."})'
              className="font-mono text-xs"
            />
            <div className="flex items-center gap-2 text-xs">
              <Switch checked={pAuthOnly} onCheckedChange={setPAuthOnly} />
              <span>Require authenticated end-user session</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            {proxyHooks.length === 0 ? (
              <p className="text-muted-foreground text-sm">No proxy webhooks added yet.</p>
            ) : (
              <div className="space-y-2">
                {proxyHooks.map((h) => (
                  <div key={h.id} className="border-border flex items-center justify-between rounded-lg border px-4 py-3">
                    <div className="flex items-center gap-3">
                      <code className="font-mono text-xs font-medium">{h.name}</code>
                      <span className="text-muted-foreground text-xs">{h.method}</span>
                      <span className="text-muted-foreground text-xs">
                        {h.authenticatedOnly ? "Auth only" : "Init session"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="destructive"
                      onClick={async () => {
                        await deleteProxyWebhookAction(appId, h.id);
                        router.refresh();
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="outbound" className="space-y-4">
        {!outboundEnabled && (
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardContent className="p-4 text-xs">
              Outbound Event Webhooks are currently disabled for this app. Enable the toggle in App Settings to dispatch events.
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Outbound Event Webhook</CardTitle>
            <CardDescription>
              Payloads are signed with HMAC-SHA256 in the <code className="font-mono">X-KeyStack-Signature</code> header.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr_auto]">
              <Input value={oName} onChange={(e) => setOName(e.target.value)} placeholder="Security Monitor" />
              <Input value={oUrl} onChange={(e) => setOUrl(e.target.value)} placeholder="https://your-server.example/hook" />
              <Button
                type="button"
                onClick={async () => {
                  const res = await createOutboundWebhookAction(appId, {
                    name: oName,
                    url: oUrl,
                    events: oEvents,
                    maxRetries: 3,
                    active: true,
                  });
                  if (!res.ok) {
                    toast.add({ title: "Error", description: res.error });
                    return;
                  }
                  setOName("");
                  setOUrl("");
                  setLastSecret(res.signingSecret);
                  toast.add({ title: "Outbound webhook created" });
                  router.refresh();
                }}
              >
                Create
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {OUTBOUND_WEBHOOK_EVENTS.map((ev) => (
                <label key={ev} className="flex cursor-pointer items-center gap-2 text-xs">
                  <Checkbox
                    checked={oEvents.includes(ev)}
                    onCheckedChange={() => toggleEvent(ev)}
                  />
                  <span className="font-mono">{ev}</span>
                </label>
              ))}
            </div>
            {lastSecret && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-emerald-500">
                  Save this HMAC signing secret now:
                </p>
                <SecretField value={lastSecret} label="Signing Secret" />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2 pt-6">
            {outboundHooks.length === 0 ? (
              <p className="text-muted-foreground text-sm">No outbound event webhooks configured.</p>
            ) : (
              outboundHooks.map((h) => (
                <div key={h.id} className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{h.name}</p>
                    <p className="text-muted-foreground truncate font-mono text-[11px]">
                      {h.events.join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={h.active}
                      onCheckedChange={async (checked) => {
                        await toggleOutboundWebhookAction(appId, h.id, checked);
                        router.refresh();
                      }}
                    />
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="destructive"
                      onClick={async () => {
                        await deleteOutboundWebhookAction(appId, h.id);
                        router.refresh();
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {deliveries.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Deliveries</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Webhook</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliveries.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="text-xs">{d.webhookName}</TableCell>
                      <TableCell className="font-mono text-xs">{d.event}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={d.success ? "success" : "failed"}
                          label={d.statusCode ? `${d.statusCode}` : d.error || "Failed"}
                        />
                      </TableCell>
                      <TableCell className="text-xs">{d.attempts}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {formatRelative(d.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </TabsContent>
    </Tabs>
  );
};
