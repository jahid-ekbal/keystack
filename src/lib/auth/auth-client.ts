"use client";

import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  twoFactorClient,
  usernameClient,
} from "better-auth/client/plugins";
import { passkeyClient } from "@better-auth/passkey/client";
import { clientEnv } from "@/lib/env/clientEnv";

export const authClient = createAuthClient({
  baseURL: clientEnv.NEXT_PUBLIC_APP_URL,
  plugins: [
    adminClient(),
    usernameClient(),
    twoFactorClient({}),
    passkeyClient(),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  changePassword,
  updateUser,
  listSessions,
  revokeSession,
  revokeOtherSessions,
} = authClient;
