"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ShellProvider } from "@/components/layout/shell-provider";
import { ScrollbarVisibilityManager } from "@/components/layout/scrollbar-visibility-manager";
import { WalletProvider } from "@/lib/local/wallet-provider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider delayDuration={300}>
        <WalletProvider>
          <ShellProvider>
            <ScrollbarVisibilityManager />
            {children}
            <Toaster position="top-center" richColors />
          </ShellProvider>
        </WalletProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
