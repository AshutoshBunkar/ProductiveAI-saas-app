"use client";

import { useState, useCallback } from 'react';
import { useAssemblyAIVoice, ToolCallHandler } from '../hooks/useAssemblyAIVoice';
import { Loader2, Mic, MicOff } from 'lucide-react';


export default function VoiceAgent() {
  const [logs, setLogs] = useState<{ id: string; msg: string }[]>([]);

  const addLog = useCallback((msg: string) => {
    setLogs((prev) => [...prev, { id: Math.random().toString(), msg }].slice(-10)); // Keep last 10 logs
  }, []);

  const handleToolCall: ToolCallHandler = async (name, args) => {
    addLog(`Tool called: ${name} with args: ${JSON.stringify(args)}`);
    // Example handler for mock tools
    if (name === 'get_weather') {
      return { weather: 'Sunny', temperature: 72, location: args.location };
    }
    return { success: true };
  };

  const {
    isConnected,
    isConnecting,
    transcript,
    connect,
    disconnect
  } = useAssemblyAIVoice({ onToolCall: handleToolCall });

  const systemPrompt = `You are a helpful and highly professional AI Assistant. 
Keep your responses conversational and concise. If asked about the weather, use the get_weather tool.`;

  const tools = [
    {
      type: "function",
      name: "get_weather",
      description: "Get the current weather for a city.",
      parameters: {
        type: "object",
        properties: { location: { type: "string" } },
        required: ["location"]
      }
    }
  ];

  const handleToggleConnect = () => {
    if (isConnected || isConnecting) {
      disconnect();
      addLog("Disconnected.");
    } else {
      addLog("Connecting...");
      connect(systemPrompt, tools);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto rounded-xl shadow-xl bg-background/50 backdrop-blur-md border border-border/50">
      <div className="text-center p-6 border-b border-border/50">
        <h2 className="text-3xl font-bold bg-gradient-to-br from-indigo-500 to-purple-500 bg-clip-text text-transparent">
          AI Voice Assistant
        </h2>
        <p className="text-sm mt-2 text-muted-foreground/80">
          Speak naturally to interact with the agent.
        </p>
      </div>
      
      <div className="flex flex-col items-center p-6 pt-8 space-y-8">
        {/* Status Indicator */}
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full animate-pulse ${isConnected ? 'bg-green-500' : isConnecting ? 'bg-yellow-500' : 'bg-red-500'}`} />
          <span className="text-sm font-medium text-foreground/80 uppercase tracking-wider">
            {isConnected ? 'Listening & Speaking' : isConnecting ? 'Connecting...' : 'Disconnected'}
          </span>
        </div>

        {/* Main Action Button */}
        <button 
          onClick={handleToggleConnect} 
          className={`w-32 h-32 rounded-full transition-all duration-300 shadow-lg flex flex-col items-center justify-center gap-2
            ${isConnected ? 'bg-red-500 hover:bg-red-600 text-white hover:scale-105 shadow-red-500/20' : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-105 shadow-indigo-500/20'}
          `}
        >
          {isConnecting ? (
            <Loader2 className="w-10 h-10 animate-spin" />
          ) : isConnected ? (
            <>
              <MicOff className="w-10 h-10" />
            </>
          ) : (
            <>
              <Mic className="w-10 h-10" />
            </>
          )}
        </button>

        {/* Transcript Box */}
        <div className="w-full space-y-4">
          <div className="bg-card/50 rounded-xl p-4 min-h-[120px] max-h-[200px] overflow-y-auto border border-border/50 transition-all duration-300">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Live Transcript</h3>
            <p className="text-foreground/90 font-medium leading-relaxed">
              {transcript || <span className="text-muted-foreground/50 italic">Start speaking...</span>}
            </p>
          </div>

          {/* Activity Logs for Tools */}
          {logs.length > 0 && (
            <div className="bg-black/5 rounded-xl p-4 max-h-[100px] overflow-y-auto border border-border/50 text-xs font-mono text-muted-foreground">
              {logs.map((log) => (
                <div key={log.id}>{log.msg}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
