import type { JSONContent } from "@tiptap/react";

type Draft = { title: string; content: JSONContent };
export type SaveState = "Saved" | "Editing" | "Saving" | "Save failed" | "Page changed" | "Title required";

export function pageSaver(version: number, save: (expected: number, draft: Draft) => Promise<number | null>,
  report: (state: SaveState) => void) {
  let pending: Draft | undefined;
  let running = false;
  let conflict = false;
  let timer: ReturnType<typeof setTimeout>;

  async function flush() {
    clearTimeout(timer);
    if (running || conflict) return;
    running = true;
    try {
      while (pending) {
        const draft = pending;
        if (!draft.title.trim()) return report("Title required");
        report("Saving");
        const result = await save(version, draft);
        if (result === null) {
          conflict = true;
          return report("Page changed");
        }
        version = result;
        if (pending === draft) {
          pending = undefined;
          report("Saved");
        }
      }
    } catch {
      clearTimeout(timer);
      report("Save failed");
    } finally {
      running = false;
    }
  }
  return {
    flush,
    dirty: () => !!pending,
    change(draft: Draft) {
      pending = draft;
      if (conflict) return;
      report("Editing");
      clearTimeout(timer);
      timer = setTimeout(flush, 800);
    },
  };
}
