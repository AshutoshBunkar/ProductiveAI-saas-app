import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function useSpaceMutation() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !document.querySelector('[role="dialog"], dialog[open]')) router.refresh();
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [router]);
  const [error, setError] = useState("");
  async function run(operation: () => Promise<unknown>) {
    setError("");
    try {
      const result = await operation();
      if (result == null || (Array.isArray(result) && !result.length)) throw new Error();
    } catch {
      setError("Could not confirm the change. Check the current workspace and try again.");
    } finally {
      router.refresh();
    }
  }
  return { run, error, refresh: () => router.refresh() };
}
