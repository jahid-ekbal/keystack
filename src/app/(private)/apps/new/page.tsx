import { PageHeader } from "@/components/shared/PageHeader";
import { CreateAppWizard } from "@/components/features/apps/CreateAppWizard";
import { clientEnv } from "@/lib/env/clientEnv";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Application | KeyStack",
};

const NewAppPage = () => {
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Create Application"
        description="Configure your new KeyStack application and select optional security modules."
      />
      <CreateAppWizard baseUrl={clientEnv.NEXT_PUBLIC_APP_URL} />
    </div>
  );
};

export default NewAppPage;
