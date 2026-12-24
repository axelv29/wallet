"use client";

import { useEffect } from "react";

import { installScrollbarVisibility } from "@/lib/ui/scrollbar-visibility";

export function ScrollbarVisibilityManager() {
  useEffect(() => installScrollbarVisibility(), []);
  return null;
}
