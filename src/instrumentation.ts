export const register = async () => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureBootstrapSeed } = await import("@/lib/auth/seed-bootstrap");
    await ensureBootstrapSeed();
  }
};
