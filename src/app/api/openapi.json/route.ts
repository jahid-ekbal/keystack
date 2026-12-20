import { NextResponse } from "next/server";
import { buildOpenApiSpec } from "@/lib/openapi/spec";
import { serverEnv } from "@/lib/env/serverEnv";

export const GET = async () => {
  const spec = buildOpenApiSpec(serverEnv.BETTER_AUTH_URL);
  return NextResponse.json(spec, {
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
};
