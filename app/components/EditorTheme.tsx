"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getUserSettings } from "@/app/settings/actions";
import type { Preferences } from "@/app/settings/preferences";

const Theme = createContext<"light" | "dark">("light");
export const useEditorTheme = () => useContext(Theme);

// These standalone editors do not mount the workspace sidebar's theme listener.
export function EditorTheme({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    let active = true;
    const media = matchMedia("(prefers-color-scheme: dark)");
    let preference: Preferences["theme"] = "system";
    function apply() {
      setTheme(preference === "system" ? (media.matches ? "dark" : "light") : preference);
    }
    apply();
    media.addEventListener("change", apply);
    void getUserSettings().then(settings => {
      if (!active) return;
      preference = settings.theme;
      apply();
    }).catch(() => { /* Keep the system theme if settings are unavailable. */ });
    return () => {
      active = false;
      media.removeEventListener("change", apply);
    };
  }, []);

  return (
    <Theme.Provider value={theme}>
      <div data-theme={theme} className="editor-workspace bg-background text-foreground">{children}</div>
    </Theme.Provider>
  );
}
