// Only retrace history inside workspace screens. Auth and invite URLs can
// perform redirects or accept invitations, so never revisit them via Back.
const workspacePath = /^\/(?:calendar|tasks|notes|whiteboard|settings|workspace-settings|workspaces\/create|ai-template-builder|ai-apps\/[^/]+|ai-assistant(?:\/[^/]+)?|pages-spaces(?:\/[^/]+(?:\/pages\/[^/]+)?)?)?\/?$/;

export function backTarget(current: URL, previous?: string) {
  if (previous) {
    const url = new URL(previous);
    if (url.origin === current.origin && workspacePath.test(url.pathname) &&
        (url.pathname !== current.pathname || url.search !== current.search)) {
      return null; // Use actual history so Forward and scroll restoration still work.
    }
  }

  const path = current.pathname;
  if (path.startsWith("/pages-spaces/")) {
    const [space, page] = path.split("/pages/");
    return page ? space : "/pages-spaces";
  }
  if (path.startsWith("/ai-apps/")) return "/ai-template-builder";
  if (path.startsWith("/ai-assistant/")) return "/ai-assistant";
  if (path === "/workspaces/create") return "/workspace-settings";
  if (path === "/settings" && current.searchParams.has("tab")) return "/settings";
  return "/";
}
