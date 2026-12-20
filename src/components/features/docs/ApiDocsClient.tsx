"use client";

import { useState } from "react";
import { Loader2, Play, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcnui/tabs";
import { Textarea } from "@/components/shadcnui/textarea";
import { Badge } from "@/components/shadcnui/badge";
import { CopyButton } from "@/components/shared/CopyButton";
import { buildSdkSnippets } from "@/lib/sdk/templates";

const ENDPOINTS = [
  { path: "/api/1.3/init", summary: "Initialize session", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", ver: "1.0.0" } },
  { path: "/api/1.3/login", summary: "End-user login", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", username: "alice", pass: "password", hwid: "DEVICE-001" } },
  { path: "/api/1.3/register", summary: "Register with key", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", username: "alice", pass: "password", key: "KSTK-XXXX-XXXX-XXXX", hwid: "DEVICE-001" } },
  { path: "/api/1.3/license", summary: "License-only auth", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", key: "KSTK-XXXX-XXXX-XXXX", hwid: "DEVICE-001" } },
  { path: "/api/1.3/upgrade", summary: "Extend or upgrade", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", username: "alice", key: "KSTK-XXXX-XXXX-XXXX" } },
  { path: "/api/1.3/check", summary: "Session heartbeat", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID" } },
  { path: "/api/1.3/var", summary: "Global/user variables", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", scope: "global", var: "motd" } },
  { path: "/api/1.3/file", summary: "Protected B2 download URL", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", fileid: "FILE_ID" } },
  { path: "/api/1.3/webhook", summary: "Server proxy webhook", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", webname: "discord-alert", body: { content: "Hello" } } },
  { path: "/api/1.3/log", summary: "Client telemetry log", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID", message: "Client started" } },
  { path: "/api/1.3/logout", summary: "Terminate session", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID" } },
  { path: "/api/1.3/flags", summary: "Remote feature flags", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", sessionid: "SESSION_ID" } },
  { path: "/api/1.3/offline-license", summary: "Signed offline .lic", body: { name: "MyApp", ownerid: "123456789", secret: "YOUR_SECRET", key: "KSTK-XXXX-XXXX-XXXX", hwid: "DEVICE-001" } },
];

interface ApiDocsClientProps {
  baseUrl: string;
  prefill?: {
    appName: string;
    ownerId: string;
    secret: string;
    version: string;
  };
}

export const ApiDocsClient = ({ baseUrl, prefill }: ApiDocsClientProps) => {
  const buildBody = (base: Record<string, unknown>) => {
    if (!prefill) return JSON.stringify(base, null, 2);
    return JSON.stringify(
      {
        ...base,
        name: prefill.appName,
        ownerid: prefill.ownerId,
        secret: prefill.secret,
        ...(base.ver ? { ver: prefill.version } : {}),
      },
      null,
      2,
    );
  };

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [requestJson, setRequestJson] = useState(() =>
    buildBody(ENDPOINTS[0].body),
  );
  const [responseText, setResponseText] = useState("");
  const [responseHeaders, setResponseHeaders] = useState("");
  const [status, setStatus] = useState<number | null>(null);
  const [sending, setSending] = useState(false);

  const snippets = buildSdkSnippets({
    baseUrl,
    appName: prefill?.appName ?? "MyApp",
    ownerId: prefill?.ownerId ?? "123456789",
    secret: prefill?.secret ?? "YOUR_APP_SECRET",
    version: prefill?.version ?? "1.0.0",
  });

  const handleSelectEndpoint = (idx: number) => {
    setSelectedIdx(idx);
    setRequestJson(buildBody(ENDPOINTS[idx].body));
    setResponseText("");
    setResponseHeaders("");
    setStatus(null);
  };

  const handleSend = async () => {
    setSending(true);
    try {
      const res = await fetch(ENDPOINTS[selectedIdx].path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestJson,
      });
      setStatus(res.status);
      const raw = await res.text();
      try {
        setResponseText(JSON.stringify(JSON.parse(raw), null, 2));
      } catch {
        setResponseText(raw);
      }
      const sigHeaders = ["x-signature", "x-timestamp", "x-nonce", "x-signature-alg"]
        .map((h) => {
          const val = res.headers.get(h);
          return val ? `${h}: ${val}` : null;
        })
        .filter(Boolean)
        .join("\n");
      setResponseHeaders(sigHeaders);
    } catch (err) {
      setStatus(0);
      setResponseText(err instanceof Error ? err.message : "Network error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Tabs defaultValue="playground" className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="playground">Interactive Playground</TabsTrigger>
          <TabsTrigger value="sdks">9-Language SDKs</TabsTrigger>
        </TabsList>
        <Link
          href="/api/openapi.json"
          target="_blank"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ExternalLink className="size-3.5" />
          <span>OpenAPI 3.1 JSON</span>
        </Link>
      </div>

      <TabsContent value="playground" className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Endpoints (/api/1.3)</CardTitle>
            <CardDescription className="text-xs">
              Select a JSON POST endpoint to inspect or test live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 p-2 pt-0">
            {ENDPOINTS.map((ep, idx) => (
              <button
                key={ep.path}
                type="button"
                onClick={() => handleSelectEndpoint(idx)}
                className={`flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors ${
                  idx === selectedIdx
                    ? "bg-primary/15 text-primary"
                    : "hover:bg-muted text-foreground"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    POST
                  </Badge>
                  <span className="truncate font-mono text-xs">{ep.path}</span>
                </div>
                <span className="text-muted-foreground mt-0.5 text-[11px]">
                  {ep.summary}
                </span>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="truncate font-mono text-base">
                POST {ENDPOINTS[selectedIdx].path}
              </CardTitle>
              <CardDescription>{ENDPOINTS[selectedIdx].summary}</CardDescription>
            </div>
            <Button type="button" size="sm" onClick={handleSend} disabled={sending}>
              {sending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Play className="size-4" />
              )}
              <span>Send Request</span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider">
                  Request Body (JSON)
                </span>
                <CopyButton value={requestJson} label="Copy JSON" size="xs" variant="ghost" />
              </div>
              <Textarea
                value={requestJson}
                onChange={(e) => setRequestJson(e.target.value)}
                rows={11}
                className="font-mono text-xs"
              />
            </div>

            {status !== null && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Response
                  </span>
                  <Badge variant={status >= 200 && status < 300 ? "default" : "destructive"}>
                    HTTP {status}
                  </Badge>
                </div>
                {responseHeaders && (
                  <pre className="border-border bg-muted/40 overflow-x-auto rounded-lg border p-3 font-mono text-[11px]">
                    {responseHeaders}
                  </pre>
                )}
                <pre className="border-border bg-muted/40 max-h-96 overflow-auto rounded-lg border p-4 font-mono text-xs">
                  {responseText}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="sdks">
        <Tabs defaultValue={snippets[0].id} className="space-y-4">
          <TabsList className="flex h-auto flex-wrap justify-start gap-1">
            {snippets.map((s) => (
              <TabsTrigger key={s.id} value={s.id} className="text-xs">
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {snippets.map((s) => (
            <TabsContent key={s.id} value={s.id}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">{s.label}</CardTitle>
                    <CardDescription>{s.category}</CardDescription>
                  </div>
                  <CopyButton value={s.code} label="Copy Code" variant="outline" size="sm" />
                </CardHeader>
                <CardContent>
                  <pre className="border-border bg-muted/40 overflow-x-auto rounded-lg border p-4 font-mono text-xs leading-relaxed">
                    {s.code}
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </TabsContent>
    </Tabs>
  );
};
