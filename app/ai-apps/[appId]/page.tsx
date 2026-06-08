import { getGeneratedApp } from "@/features/ai-apps/actions";
import DynamicAppRenderer from "@/features/ai-apps/components/DynamicAppRenderer";
import { notFound } from "next/navigation";

export default async function AIAppPage({ params }: { params: Promise<{ appId: string }> }) {
  const { appId: appIdParam } = await params;
  const appId = parseInt(appIdParam);
  if (isNaN(appId)) return notFound();

  const res = await getGeneratedApp(appId);
  if (!res.success || !res.app) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">App not found</h2>
          <p className="text-muted-foreground">The application you are looking for does not exist or you do not have permission to view it.</p>
        </div>
      </div>
    );
  }

  const config = res.app.jsonConfig;

  return <DynamicAppRenderer config={config as any} />;
}
