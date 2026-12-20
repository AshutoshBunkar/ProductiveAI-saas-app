import AITemplateBuilderView from "@/features/ai-apps/components/AITemplateBuilderView";
import { getGeneratedApps } from "@/features/ai-apps/actions";

export default async function AITemplateBuilderPage() {
  const result = await getGeneratedApps();
  return <AITemplateBuilderView initialApps={result.success ? result.apps : []}
    loadError={result.success ? "" : result.error} />;
}
