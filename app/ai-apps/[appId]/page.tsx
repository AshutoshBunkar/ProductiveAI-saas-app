import Link from "next/link";
import { notFound } from "next/navigation";
import { getGeneratedApp } from "@/features/ai-apps/actions";
import DynamicAppRenderer from "@/features/ai-apps/components/DynamicAppRenderer";

export default async function AIAppPage({params}:{params:Promise<{appId:string}>}) {
  const {appId} = await params;
  if (!/^[1-9]\d{0,9}$/.test(appId) || Number(appId)>2147483647) notFound();
  const result = await getGeneratedApp(Number(appId));
  if (!result.success) return <main className="ai-panel m-auto space-y-4 text-center">
    <p role="alert">{result.error}</p>
    <Link className="ai-secondary" href="/ai-template-builder">Return to app library</Link>
  </main>;
  return <DynamicAppRenderer key={appId} id={Number(appId)} initial={result.saved} original={result.original}/>;
}
