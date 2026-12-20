"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";
import { Toaster } from "../shadcnui/toast";
import { TooltipProvider } from "../shadcnui/tooltip";

type ThemeProviderProps = ComponentProps<typeof NextThemesProvider>;

const ThemeProvider = ({ children, ...props }: ThemeProviderProps) => {
  return (
    <NextThemesProvider {...props}>
      <TooltipProvider delay={200}>{children}</TooltipProvider>
      <Toaster timeout={2500} />
    </NextThemesProvider>
  );
};

export default ThemeProvider;
