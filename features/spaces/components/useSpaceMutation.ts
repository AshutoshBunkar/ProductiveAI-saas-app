import { useRouter } from "next/navigation";
import { useState } from "react";

export function useSpaceMutation() {
  const router = useRouter();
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
