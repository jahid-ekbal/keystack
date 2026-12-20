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
import { CopyButton } from "@/components/shared/CopyButton";
import {
  deleteAppVariableAction,
  upsertAppVariableAction,
} from "@/server/actions/security-toolkit";

interface VariablesClientProps {
  appId: string;
  variables: Array<{
    id: string;
    key: string;
    value: string;
    authenticatedOnly: boolean;
  }>;
}

export const VariablesClient = ({ appId, variables }: VariablesClientProps) => {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [authOnly, setAuthOnly] = useState(true);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add / Update Global Variable</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[220px_1fr_auto]">
            <Input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="variable_key"
              className="font-mono"
            />
            <Input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Secret or config value"
            />
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                const res = await upsertAppVariableAction(appId, {
                  key,
                  value,
                  authenticatedOnly: authOnly,
                });
                if (!res.ok) {
                  toast.add({ title: "Error", description: res.error });
                  return;
                }
                setKey("");
                setValue("");
                toast.add({ title: "Variable saved" });
                router.refresh();
              }}
            >
              Save
            </Button>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Switch checked={authOnly} onCheckedChange={setAuthOnly} />
            <span>Require authenticated end-user session</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Auth Required</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variables.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground py-6 text-center text-sm">
                    No global variables yet.
                  </TableCell>
                </TableRow>
              ) : (
                variables.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-xs">{v.key}</TableCell>
                    <TableCell className="max-w-xs truncate font-mono text-xs">{v.value}</TableCell>
                    <TableCell className="text-xs">{v.authenticatedOnly ? "Yes" : "Public"}</TableCell>
                    <TableCell className="space-x-1 text-right">
                      <CopyButton value={v.value} label="Value" />
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="destructive"
                        onClick={async () => {
                          await deleteAppVariableAction(appId, v.id);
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
