import AITemplateBuilderView from "@/features/ai-apps/components/AITemplateBuilderView";
import { getGeneratedApps } from "@/features/ai-apps/actions";

export default async function AITemplateBuilderPage() {
  const res = await getGeneratedApps();
  const initialApps = res.success ? res.apps : [];

  return <AITemplateBuilderView initialApps={initialApps || []} />;
}
