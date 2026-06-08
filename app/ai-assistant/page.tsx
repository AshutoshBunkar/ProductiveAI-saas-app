import { ChatInterface } from "@/features/ai-assistant/components/ChatInterface";
import VoiceAgent from "./components/VoiceAgent";

export default function AIAssistantEmptyPage() {
  return (
    <div className="flex flex-col space-y-6 p-6">
      <VoiceAgent />
      <ChatInterface />
    </div>
  );
}
