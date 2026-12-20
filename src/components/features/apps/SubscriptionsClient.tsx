"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Field, FieldError, FieldLabel } from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import {
  createSubscriptionSchema,
  type CreateSubscriptionInput,
} from "@/lib/zodSchema";
import {
  createSubscriptionAction,
  deleteSubscriptionAction,
} from "@/server/actions/licensing";

interface SubscriptionsClientProps {
  appId: string;
  subscriptions: Array<{
    id: string;
    name: string;
    level: number;
    description: string | null;
    licensesCount: number;
    usersCount: number;
  }>;
}

export const SubscriptionsClient = ({
  appId,
  subscriptions,
}: SubscriptionsClientProps) => {
  const router = useRouter();
  const form = useForm<CreateSubscriptionInput>({
    resolver: zodResolver(createSubscriptionSchema),
    defaultValues: { name: "", level: 1, description: "" },
    mode: "all",
  });

  const onSubmit = async (values: CreateSubscriptionInput) => {
    const res = await createSubscriptionAction(appId, values);
    if (!res.ok) {
      toast.add({ title: "Error", description: res.error });
      return;
    }
    form.reset();
    toast.add({ title: "Subscription created" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Subscription Tier</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_120px_1fr_auto] sm:items-end">
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Tier Name</FieldLabel>
                  <Input {...field} id={field.name} placeholder="Pro / VIP / Beta" />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="level"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>Level</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="number"
                    min={0}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  />
                </Field>
              )}
            />
            <Controller
              name="description"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                  <Input {...field} id={field.name} placeholder="Optional description" />
                </Field>
              )}
            />
            <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
              <span>Add Tier</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Licenses</TableHead>
                <TableHead>Active Users</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscriptions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-medium">{s.name}</p>
                    {s.description && (
                      <p className="text-muted-foreground text-xs">{s.description}</p>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{s.level}</TableCell>
                  <TableCell className="text-xs">{s.licensesCount}</TableCell>
                  <TableCell className="text-xs">{s.usersCount}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-xs"
                      onClick={async () => {
                        const res = await deleteSubscriptionAction(appId, s.id);
                        if (!res.ok) {
                          toast.add({ title: "Cannot delete", description: res.error });
                          return;
                        }
                        router.refresh();
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
