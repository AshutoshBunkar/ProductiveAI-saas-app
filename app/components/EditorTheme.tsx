import type { ReactNode } from "react";
export { useResolvedTheme as useEditorTheme } from "./ThemeProvider";

export function EditorTheme({ children, scene }: { children: ReactNode; scene: "notes" | "whiteboard" | "ai-assistant" }) {
  return <div data-scene={scene} className="editor-workspace bg-background text-foreground">{children}</div>;
}
