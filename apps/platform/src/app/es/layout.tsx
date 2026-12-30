"use client";

import { useEffect, type ReactNode } from "react";
import "./spanish.css";

export default function SpanishLayout({ children }: { children: ReactNode }) {
  // The shared root persists across navigation. The page also marks its server-rendered content in Spanish.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = "es";
    return () => { root.lang = previous; };
  }, []);

  return children;
}
