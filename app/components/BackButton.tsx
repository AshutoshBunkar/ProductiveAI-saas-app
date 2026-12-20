"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { backTarget } from "./backNavigation";

type BrowserNavigation = {
  currentEntry: { index: number } | null;
  entries(): { url: string | null }[];
};

export default function BackButton({ label = false }: { label?: boolean }) {
  const router = useRouter();
  function goBack() {
    const nav = (window as Window & { navigation?: BrowserNavigation }).navigation;
    const index = nav?.currentEntry?.index ?? 0;
    const previous = index > 0 ? nav?.entries()[index - 1]?.url : null;
    const target = backTarget(new URL(window.location.href), previous ?? undefined);
    if (target === null) router.back();
    else router.replace(target);
  }

  return (
    <button type="button" aria-label="Back" title="Back" onClick={goBack}
      className={"workspace-back liquid-nav" + (label ? " workspace-back-wide" : "")}>
      <ArrowLeft size={18} aria-hidden="true" />
      {label && <span>Back</span>}
    </button>
  );
}
