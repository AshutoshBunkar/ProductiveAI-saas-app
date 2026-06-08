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
    <div className="flex h-[calc(100vh-4rem)] bg-background">
      {/* Sidebar - hidden on very small screens, visible on md+ */}
      <div className="hidden md:block w-64 border-r shrink-0">
        <Sidebar />
      </div>
      
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative h-full">
        {children}
      </div>
    </div>
  );
}
