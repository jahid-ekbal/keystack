"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFilePicker } from "use-file-picker";
import { Download, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Input } from "@/components/shadcnui/input";
import { Field, FieldLabel } from "@/components/shadcnui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { CopyButton } from "@/components/shared/CopyButton";
import { formatBytes } from "@/lib/utils/api-response";
import { formatDateShort } from "@/lib/utils/formatDate";

interface FilesClientProps {
  appId: string;
  storageConfigured: boolean;
  files: Array<{
    id: string;
    name: string;
    sizeBytes: number;
    contentType: string;
    sha256: string | null;
    minSubLevel: number;
    downloadCount: number;
    createdAt: string;
  }>;
}

const computeSha256Hex = async (file: File): Promise<string> => {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

export const FilesClient = ({
  appId,
  storageConfigured,
  files,
}: FilesClientProps) => {
  const router = useRouter();
  const [minSubLevel, setMinSubLevel] = useState(0);
  const [uploading, setUploading] = useState(false);

  const { openFilePicker } = useFilePicker({
    readAs: "ArrayBuffer",
    multiple: false,
    onFilesSuccessfullySelected: async ({ plainFiles }) => {
      const file = plainFiles?.[0];
      if (!file) return;
      setUploading(true);
      try {
        const contentType = file.type || "application/octet-stream";
        const presignRes = await fetch("/api/storage/files/presign-upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appId,
            fileName: file.name,
            contentType,
            sizeBytes: file.size,
          }),
        });
        const presign = (await presignRes.json()) as {
          uploadUrl?: string;
          b2Key?: string;
          error?: string;
        };
        if (!presignRes.ok || !presign.uploadUrl || !presign.b2Key) {
          toast.add({
            title: "Upload init failed",
            description: presign.error || "Check Backblaze B2 configuration.",
          });
          return;
        }

        const putRes = await fetch(presign.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: file,
        });
        if (!putRes.ok) {
          toast.add({
            title: "Direct upload failed",
            description: "Ensure Backblaze B2 CORS rules allow PUT from this origin.",
          });
          return;
        }

        const sha256 = file.size <= 100 * 1024 * 1024 ? await computeSha256Hex(file) : undefined;
        const confirmRes = await fetch("/api/storage/files/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appId,
            b2Key: presign.b2Key,
            name: file.name,
            contentType,
            sizeBytes: file.size,
            sha256,
            minSubLevel,
          }),
        });
        if (!confirmRes.ok) {
          toast.add({ title: "Confirm failed", description: "File metadata could not be saved." });
          return;
        }
        toast.add({ title: "Uploaded", description: `${file.name} stored in Backblaze B2.` });
        router.refresh();
      } finally {
        setUploading(false);
      }
    },
  });

  const handleDownload = async (fileId: string) => {
    const res = await fetch(`/api/storage/files/${fileId}`);
    const data = (await res.json()) as { downloadUrl?: string; error?: string };
    if (!res.ok || !data.downloadUrl) {
      toast.add({ title: "Download failed", description: data.error || "Unavailable." });
      return;
    }
    window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload Protected File (Backblaze B2)</CardTitle>
          <CardDescription>
            Files upload directly via presigned PUT URLs and are served only to authorized subscription tiers via short-lived presigned GET URLs.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <Field className="max-w-[180px]">
            <FieldLabel htmlFor="min-sub-level">Min Sub Level</FieldLabel>
            <Input
              id="min-sub-level"
              type="number"
              min={0}
              value={minSubLevel}
              onChange={(e) => setMinSubLevel(Number(e.target.value))}
            />
          </Field>
          <Button
            type="button"
            size="sm"
            disabled={uploading || !storageConfigured}
            onClick={openFilePicker}
          >
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            <span>Select & Upload File</span>
          </Button>
          {!storageConfigured && (
            <p className="text-muted-foreground text-xs">
              Add S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in .env to enable Backblaze B2 uploads.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Min Level</TableHead>
                <TableHead>Downloads</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground py-6 text-center text-sm">
                    No protected files uploaded yet.
                  </TableCell>
                </TableRow>
              ) : (
                files.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <code className="font-mono text-[11px]">{f.id.slice(0, 10)}...</code>
                        <CopyButton value={f.id} label="File ID" />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{f.name}</TableCell>
                    <TableCell className="text-xs">{formatBytes(f.sizeBytes)}</TableCell>
                    <TableCell className="font-mono text-xs">{f.minSubLevel}</TableCell>
                    <TableCell className="text-xs">{f.downloadCount}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">{formatDateShort(f.createdAt)}</TableCell>
                    <TableCell className="space-x-1 text-right">
                      <Button type="button" size="xs" variant="outline" onClick={() => handleDownload(f.id)}>
                        <Download className="size-3" />
                        <span>Get</span>
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="destructive"
                        onClick={async () => {
                          await fetch(`/api/storage/files/${f.id}`, { method: "DELETE" });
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
