import { PageHeader } from "@/components/shared/PageHeader";
import { ApiDocsClient } from "@/components/features/docs/ApiDocsClient";
import { clientEnv } from "@/lib/env/clientEnv";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "API Reference & SDKs | KeyStack",
  description: "Interactive OpenAPI 3.1 playground and 9-language SDK templates.",
};

const DocsPage = () => {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <PageHeader
        title="KeyStack API v1.3 & SDKs"
        description="Test every JSON REST endpoint interactively and copy starter snippets for 9 languages."
      />
      <ApiDocsClient baseUrl={clientEnv.NEXT_PUBLIC_APP_URL} />
    </div>
  );
};

export default DocsPage;
