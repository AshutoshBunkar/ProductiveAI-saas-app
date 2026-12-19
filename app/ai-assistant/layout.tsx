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
    <div className="flex flex-col md:flex-row h-[calc(100dvh-4rem)] bg-background">
      <Sidebar />
      <div className="flex-1 min-h-0 min-w-0 flex flex-col relative">
        {children}
      </div>
    </div>
  );
}
