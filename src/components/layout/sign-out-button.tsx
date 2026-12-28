"use client";

import { LogOutIcon } from "lucide-react";

import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button
        type="submit"
        variant="ghost"
        size="icon-sm"
        className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
      >
        <LogOutIcon />
      </Button>
    </form>
  );
}
