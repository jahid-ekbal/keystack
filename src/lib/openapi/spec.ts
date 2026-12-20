export const buildOpenApiSpec = (baseUrl: string) => {
  const endpoint = (
    summary: string,
    description: string,
    properties: Record<string, unknown>,
    required: string[],
  ) => ({
    post: {
      summary,
      description,
      tags: ["KeyStack Client API v1.3"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required,
              properties: {
                name: { type: "string", example: "MyApp" },
                ownerid: { type: "string", example: "123456789" },
                secret: { type: "string", example: "64-char-hex-secret" },
                ...properties,
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Success response (signed with Ed25519 headers when enabled)",
        },
        "400": { description: "Missing or invalid request parameters" },
        "401": { description: "Invalid secret, session, or Ed25519 signature" },
        "403": { description: "Blocked, banned, paused, or unauthorized" },
        "426": { description: "Outdated client version (auto-update URL included)" },
        "429": { description: "Rate limit exceeded" },
      },
    },
  });

  return {
    openapi: "3.1.0",
    info: {
      title: "KeyStack Client API",
      version: "1.3.0",
      description:
        "Self-hosted, open-source software licensing and authentication API compatible with KeyAuth-style flows plus Ed25519 anti-replay, offline .lic envelopes, floating seats, binary hash checks, and feature flags.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/1.3/init": endpoint(
        "Initialize Session",
        "Creates a short-lived client session token and returns app metadata and enabled feature toggles.",
        {
          ver: { type: "string", example: "1.0.0" },
          hwid: { type: "string", example: "HWID-001" },
          hash: { type: "string", example: "sha256-of-client-binary" },
        },
        ["name", "ownerid", "secret"],
      ),
      "/api/1.3/login": endpoint(
        "End-User Login",
        "Authenticates an end-user using Argon2id password verification, HWID lock or floating seats, and active subscriptions.",
        {
          sessionid: { type: "string" },
          username: { type: "string", example: "alice" },
          pass: { type: "string", example: "secret123" },
          hwid: { type: "string", example: "HWID-001" },
          ver: { type: "string", example: "1.0.0" },
          hash: { type: "string" },
        },
        ["name", "ownerid", "secret", "sessionid", "username", "pass"],
      ),
      "/api/1.3/register": endpoint(
        "Register with License Key",
        "Creates a new end-user account and consumes an unused license key atomically.",
        {
          sessionid: { type: "string" },
          username: { type: "string", example: "alice" },
          pass: { type: "string", example: "secret123" },
          key: { type: "string", example: "KSTK-ABCD-EFGH-IJKL" },
          hwid: { type: "string", example: "HWID-001" },
        },
        ["name", "ownerid", "secret", "sessionid", "username", "pass", "key"],
      ),
      "/api/1.3/license": endpoint(
        "One-Step License Auth",
        "Authenticates directly with a license key without a separate username/password.",
        {
          sessionid: { type: "string" },
          key: { type: "string", example: "KSTK-ABCD-EFGH-IJKL" },
          hwid: { type: "string", example: "HWID-001" },
        },
        ["name", "ownerid", "secret", "sessionid", "key"],
      ),
      "/api/1.3/upgrade": endpoint(
        "Upgrade / Extend Subscription",
        "Redeems an unused license key to extend expiry or grant a higher tier subscription.",
        {
          username: { type: "string" },
          key: { type: "string" },
        },
        ["name", "ownerid", "secret", "username", "key"],
      ),
      "/api/1.3/check": endpoint(
        "Session Heartbeat",
        "Verifies the session is still valid, not banned, and not paused.",
        {
          sessionid: { type: "string" },
        },
        ["name", "ownerid", "secret", "sessionid"],
      ),
      "/api/1.3/var": endpoint(
        "Read/Write Variables",
        "Reads global variables or reads/writes per-user variables.",
        {
          sessionid: { type: "string" },
          scope: { type: "string", enum: ["global", "user"], default: "global" },
          var: { type: "string", example: "motd" },
          data: { type: "string", description: "Optional value to write for user scope" },
        },
        ["name", "ownerid", "secret", "var"],
      ),
      "/api/1.3/file": endpoint(
        "Protected File Download",
        "Returns a short-lived Backblaze B2 pre-signed URL for authorized subscription levels.",
        {
          sessionid: { type: "string" },
          fileid: { type: "string" },
        },
        ["name", "ownerid", "secret", "sessionid", "fileid"],
      ),
      "/api/1.3/webhook": endpoint(
        "Server-Side Proxy Webhook",
        "Forwards a request through KeyStack without exposing secret URLs inside client binaries.",
        {
          sessionid: { type: "string" },
          webname: { type: "string", example: "discord-alert" },
          body: { type: "object" },
        },
        ["name", "ownerid", "secret", "webname"],
      ),
      "/api/1.3/log": endpoint(
        "Client Telemetry Log",
        "Writes a custom client event log into the application audit trail.",
        {
          sessionid: { type: "string" },
          message: { type: "string", example: "App launched" },
          pcuser: { type: "string", example: "johndoe" },
          hwid: { type: "string" },
        },
        ["name", "ownerid", "secret", "message"],
      ),
      "/api/1.3/logout": endpoint(
        "Logout Session",
        "Immediately terminates the active session.",
        {
          sessionid: { type: "string" },
        },
        ["name", "ownerid", "secret", "sessionid"],
      ),
      "/api/1.3/flags": endpoint(
        "Remote Feature Flags & Kill-Switch",
        "Fetches all remote feature flags and kill-switch states (when enabled for the app).",
        {
          sessionid: { type: "string" },
        },
        ["name", "ownerid", "secret"],
      ),
      "/api/1.3/offline-license": endpoint(
        "Generate Signed Offline License (.lic)",
        "Issues an Ed25519-signed offline license envelope with configured grace period.",
        {
          key: { type: "string" },
          hwid: { type: "string" },
        },
        ["name", "ownerid", "secret", "key"],
      ),
    },
  };
};
