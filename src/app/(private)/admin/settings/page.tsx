import { PageHeader } from "@/components/shared/PageHeader";
import { InstanceSettingsClient } from "@/components/features/admin/InstanceSettingsClient";
import { requireAdmin } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Instance Settings | KeyStack",
};

const AdminSettingsPage = async () => {
  await requireAdmin();
  const setting = await prisma.instanceSetting.findUnique({
    where: { id: "default" },
  });

  const retention =
    setting?.defaultLogRetentionDays === 7 ||
    setting?.defaultLogRetentionDays === 30
      ? setting.defaultLogRetentionDays
      : 14;

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Instance Settings"
        description="Toggle open registration mode and configure global Neon Free Tier retention defaults."
      />
      <InstanceSettingsClient
        initialValues={{
          publicRegistrationEnabled: setting?.publicRegistrationEnabled ?? true,
          defaultLogRetentionDays: retention,
        }}
      />
    </div>
  );
};

export default AdminSettingsPage;
