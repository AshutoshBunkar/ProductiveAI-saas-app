// Only return to application routes. Login, sync and API routes cannot be destinations.
export function destination(raw: string | undefined | null, origin = "https://local.invalid") {
  if (!raw || /[\\\x00-\x1f]/.test(raw)) return "/";
  try {
    const url = new URL(raw, origin);
    if (url.origin !== origin || !/^\/(?:invite|workspaces|workspace-settings|notes|tasks|calendar|pages-spaces|whiteboard|ai-assistant|ai-apps|ai-template-builder|settings)(?:\/|$)/.test(url.pathname)) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export function syncPath(next: string, refreshed = false) {
  const query = new URLSearchParams();
  if (next !== "/") query.set("next", next);
  if (refreshed) query.set("refreshed", "1");
  return "/sync-user" + (query.size ? "?" + query : "");
}
