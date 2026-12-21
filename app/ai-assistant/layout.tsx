import { EditorTheme } from "@/app/components/EditorTheme";
import "../ai.css";
import { Sidebar } from "@/features/ai-assistant/components/Sidebar";

export const metadata = {
  title: "AI Assistant",
  description: "Your intelligent productivity companion.",
};

export default function AIAssistantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <EditorTheme scene="ai-assistant">
      <div className="ai-view ai-chat flex h-dvh flex-col gap-3 overflow-hidden p-2 md:flex-row md:gap-5 md:p-4">
        <Sidebar />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </EditorTheme>
  );
}
