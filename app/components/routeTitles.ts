export const tabTitles = {
  "/": "Dashboard",
  "/ai-assistant": "AI Assistant",
  "/calendar": "Calendar",
  "/tasks": "Tasks",
  "/notes": "Notes",
  "/whiteboard": "Whiteboard",
  "/pages-spaces": "Pages & Spaces",
  "/ai-template-builder": "AI App Builder",
  "/settings": "Settings",
  "/workspace-settings": "Workspace settings",
} as const;

// Keep IDs, invitation tokens and document names out of loading announcements.
export function routeTitle(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (Object.hasOwn(tabTitles, path)) return tabTitles[path as keyof typeof tabTitles];
  switch (path.split("/")[1]) {
    case "ai-assistant": return "conversation";
    case "ai-apps": return "AI app";
    case "pages-spaces": return path.includes("/pages/") ? "page" : "space";
    case "sign-in": return "sign-in";
    case "sign-up": return "sign-up";
    case "sync-user": return "account setup";
    case "invite": return "board invitation";
    case "workspaces": return path === "/workspaces/create" ? "workspace setup" : "workspace invitation";
    default: return "page";
  }
}
