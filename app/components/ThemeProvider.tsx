"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef, createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import type { Preferences } from "../settings/preferences";

type Preference = Preferences["theme"];
type Resolved = Exclude<Preference, "system">;
const Theme = createContext<Resolved>("light");
export const useResolvedTheme = () => useContext(Theme);

function valid(value: unknown): value is Preference {
  return value === "dark" || value === "light" || value === "system";
}

// Insert once in the server head, even when Next streams multiple chunks.
// Client navigation and recovery use ThemeProvider's layout effect instead.
export function ThemeBootstrap({ cacheKey }: { cacheKey: string | null }) {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <script data-cache-key={cacheKey ?? undefined} dangerouslySetInnerHTML={{ __html: `
        (() => {
          const root = document.documentElement;
          let value = root.dataset.theme;
          const key = document.currentScript.dataset.cacheKey;
          try { if (!value && key) value = localStorage.getItem(key); } catch {}
          root.dataset.theme = value === "light" || value === "dark" ? value :
            matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        })();
      ` }} />
    );
  });
  return null;
}

export function ThemeProvider({ initial, cacheKey, children }: {
  initial: Preference | null;
  cacheKey: string | null;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Resolved>(initial === "dark" ? "dark" : "light");

  useLayoutEffect(() => {
    const root = document.documentElement;
    const media = matchMedia("(prefers-color-scheme: dark)");
    let preference = initial ?? "system";
    let timer: number | undefined;
    try {
      if (cacheKey && initial) localStorage.setItem(cacheKey, initial);
      else if (cacheKey) {
        const cached = localStorage.getItem(cacheKey);
        if (valid(cached)) preference = cached;
      }
    } catch { /* Storage may be disabled. */ }

    function apply() {
      const next = preference === "system" ? (media.matches ? "dark" : "light") : preference;
      if (root.dataset.theme !== next) root.dataset.theme = next;
      setTheme(next);
    }
    function saved(event: Event) {
      const value = (event as CustomEvent).detail;
      if (!valid(value) || value === preference) return;
      preference = value;
      root.classList.add("theme-changing");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => root.classList.remove("theme-changing"), 240);
      apply();
      try { if (cacheKey) localStorage.setItem(cacheKey, value); } catch { /* Optional cache. */ }
    }
    function sync(event: StorageEvent) {
      if (cacheKey && event.key === cacheKey && valid(event.newValue)) {
        preference = event.newValue;
        apply();
      }
    }
    apply();
    media.addEventListener("change", apply);
    window.addEventListener("storage", sync);
    window.addEventListener("zspace-theme", saved);
    return () => {
      window.clearTimeout(timer);
      root.classList.remove("theme-changing");
      media.removeEventListener("change", apply);
      window.removeEventListener("storage", sync);
      window.removeEventListener("zspace-theme", saved);
    };
  }, [initial, cacheKey]);

  return <Theme.Provider value={theme}>{children}</Theme.Provider>;
}
