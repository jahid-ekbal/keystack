"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import { Input } from "@/components/shadcnui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcnui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/shadcnui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { CopyButton } from "@/components/shared/CopyButton";
import {
  addBinaryHashAction,
  addBlacklistAction,
  addIpWhitelistAction,
  deleteBinaryHashAction,
  deleteBlacklistAction,
  deleteIpWhitelistAction,
} from "@/server/actions/security-toolkit";
import { regenerateEd25519Action } from "@/server/actions/apps";

interface SecurityClientProps {
  appId: string;
  ed25519Enabled: boolean;
  ed25519PublicKey: string | null;
  blacklist: Array<{
    id: string;
    type: string;
    value: string;
    reason: string | null;
  }>;
  whitelist: Array<{ id: string; ipCidr: string; note: string | null }>;
  hashes: Array<{
    id: string;
    sha256: string;
    label: string | null;
    version: string | null;
  }>;
}

const BLACKLIST_TYPES: Record<"ip" | "hwid" | "username" | "country", string> =
  {
    ip: "IP Address",
    hwid: "HWID",
    username: "Username",
    country: "Country Code (ISO)",
  };

export const SecurityClient = ({
  appId,
  ed25519Enabled,
  ed25519PublicKey,
  blacklist,
  whitelist,
  hashes,
}: SecurityClientProps) => {
  const router = useRouter();
  const [blType, setBlType] = useState<"ip" | "hwid" | "username" | "country">(
    "ip",
  );
  const [blValue, setBlValue] = useState("");
  const [blReason, setBlReason] = useState("");
  const [wlIp, setWlIp] = useState("");
  const [wlNote, setWlNote] = useState("");
  const [hashVal, setHashVal] = useState("");
  const [hashLabel, setHashLabel] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <Tabs
      defaultValue="blacklist"
      className="w-full space-y-6">
      <TabsList className="flex h-auto flex-wrap justify-start gap-1">
        <TabsTrigger value="blacklist">
          Blacklist ({blacklist.length})
        </TabsTrigger>
        <TabsTrigger value="whitelist">
          IP Whitelist ({whitelist.length})
        </TabsTrigger>
        <TabsTrigger value="hashes">
          SHA-256 Hashes ({hashes.length})
        </TabsTrigger>
        <TabsTrigger value="ed25519">Ed25519 Keys</TabsTrigger>
      </TabsList>

      <TabsContent
        value="blacklist"
        className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Blacklist Rule</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select
              items={BLACKLIST_TYPES}
              value={blType}
              onValueChange={(val) => {
                if (
                  val === "ip" ||
                  val === "hwid" ||
                  val === "username" ||
                  val === "country"
                ) {
                  setBlType(val);
                }
              }}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(BLACKLIST_TYPES).map(([val, label]) => (
                  <SelectItem
                    key={val}
                    value={val}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={blValue}
              onChange={(e) => setBlValue(e.target.value)}
              placeholder="Value to block"
              className="flex-1"
            />
            <Input
              value={blReason}
              onChange={(e) => setBlReason(e.target.value)}
              placeholder="Reason (optional)"
              className="flex-1"
            />
            <Button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await addBlacklistAction(appId, {
                    type: blType,
                    value: blValue,
                    reason: blReason,
                  });
                  if (!res.ok) {
                    toast.add({ title: "Error", description: res.error });
                    return;
                  }
                  setBlValue("");
                  setBlReason("");
                  router.refresh();
                } finally {
                  setBusy(false);
                }
              }}>
              Block
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="overflow-x-auto pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {blacklist.length === 0 ?
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-muted-foreground py-6 text-center text-sm">
                      No blacklist entries.
                    </TableCell>
                  </TableRow>
                : blacklist.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="text-xs uppercase">
                        {b.type}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {b.value}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {b.reason || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          onClick={async () => {
                            await deleteBlacklistAction(appId, b.id);
                            router.refresh();
                          }}>
                          <Trash2 className="size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                }
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent
        value="whitelist"
        className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add IP / CIDR Whitelist</CardTitle>
            <CardDescription>
              When at least one entry exists, only matching IPs may call
              login/register/license endpoints.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              value={wlIp}
              onChange={(e) => setWlIp(e.target.value)}
              placeholder="1.2.3.4 or 10.0.0.0/24"
            />
            <Input
              value={wlNote}
              onChange={(e) => setWlNote(e.target.value)}
              placeholder="Note (optional)"
            />
            <Button
              type="button"
              onClick={async () => {
                const res = await addIpWhitelistAction(appId, {
                  ipCidr: wlIp,
                  note: wlNote,
                });
                if (!res.ok) {
                  toast.add({ title: "Error", description: res.error });
                  return;
                }
                setWlIp("");
                setWlNote("");
                router.refresh();
              }}>
              Allow
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            {whitelist.length === 0 ?
              <p className="text-muted-foreground text-sm">
                All IPs are allowed (whitelist empty).
              </p>
            : <div className="space-y-2">
                {whitelist.map((w) => (
                  <div
                    key={w.id}
                    className="border-border flex items-center justify-between rounded-lg border px-4 py-2.5">
                    <div>
                      <code className="font-mono text-xs">{w.ipCidr}</code>
                      {w.note && (
                        <p className="text-muted-foreground text-xs">
                          {w.note}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="destructive"
                      onClick={async () => {
                        await deleteIpWhitelistAction(appId, w.id);
                        router.refresh();
                      }}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            }
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent
        value="hashes"
        className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Allowed Binary SHA-256 Hashes
            </CardTitle>
            <CardDescription>
              Used when Binary Hash Verification is enabled in App Settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              value={hashVal}
              onChange={(e) => setHashVal(e.target.value)}
              placeholder="64-character SHA-256 hex digest"
              className="flex-1 font-mono text-xs"
            />
            <Input
              value={hashLabel}
              onChange={(e) => setHashLabel(e.target.value)}
              placeholder="Build label (e.g. v1.0.0 win64)"
              className="flex-1"
            />
            <Button
              type="button"
              onClick={async () => {
                const res = await addBinaryHashAction(appId, {
                  sha256: hashVal,
                  label: hashLabel,
                });
                if (!res.ok) {
                  toast.add({ title: "Error", description: res.error });
                  return;
                }
                setHashVal("");
                setHashLabel("");
                router.refresh();
              }}>
              Add Hash
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            {hashes.length === 0 ?
              <p className="text-muted-foreground text-sm">
                No binary hashes registered yet.
              </p>
            : <div className="space-y-2">
                {hashes.map((h) => (
                  <div
                    key={h.id}
                    className="border-border flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5">
                    <div className="min-w-0">
                      <code className="block truncate font-mono text-xs">
                        {h.sha256}
                      </code>
                      {h.label && (
                        <p className="text-muted-foreground text-xs">
                          {h.label}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="destructive"
                      onClick={async () => {
                        await deleteBinaryHashAction(appId, h.id);
                        router.refresh();
                      }}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            }
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="ed25519">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Ed25519 Public Key</CardTitle>
              <CardDescription>
                {ed25519Enabled ?
                  "Embed this public key in your client binary to verify X-Signature headers and offline .lic files."
                : "Ed25519 signing is currently OFF. Generate a keypair or enable it in App Settings."
                }
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await regenerateEd25519Action(appId);
                  if (res.ok) {
                    toast.add({
                      title: "Keypair regenerated",
                      description: "Update clients with the new public key.",
                    });
                    router.refresh();
                  }
                } finally {
                  setBusy(false);
                }
              }}>
              {busy ?
                <Loader2 className="size-4 animate-spin" />
              : <RefreshCcw className="size-4" />}
              <span>Regenerate Keypair</span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {ed25519PublicKey ?
              <>
                <div className="flex justify-end">
                  <CopyButton
                    value={ed25519PublicKey}
                    label="Copy Public Key"
                    size="sm"
                    variant="outline"
                  />
                </div>
                <pre className="border-border bg-muted/40 overflow-x-auto rounded-lg border p-4 font-mono text-xs">
                  {ed25519PublicKey}
                </pre>
              </>
            : <p className="text-muted-foreground text-sm">
                No Ed25519 keypair generated yet.
              </p>
            }
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
};
