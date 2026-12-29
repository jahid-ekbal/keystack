"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useHydrated } from "@/hooks/useHydrated";

export const ThemedVaultBackdrop = () => {
  const mounted = useHydrated();
  const { resolvedTheme } = useTheme();
  const isLight = mounted && resolvedTheme === "light";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <Image
        src={
          isLight
            ? "/assets/images/auth-vault-backdrop-light.svg"
            : "/assets/images/auth-vault-backdrop-dark.svg"
        }
        alt=""
        fill
        priority
        className="object-cover opacity-90"
      />
    </div>
  );
};
