"use client";

import { useState } from "react";
import { Button, Textarea, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Badge, Input, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui-mock";
import { MoreVertical, ExternalLink, Play, Copy, Pin, PinOff, Trash, Settings } from "lucide-react";
import { generateAppConfig, togglePinGeneratedApp, deleteGeneratedApp } from "@/features/ai-apps/actions";
import { useRouter } from "next/navigation";

export default function AITemplateBuilderView({ initialApps }: { initialApps: any[] }) {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const router = useRouter();

  const handleGenerate = async () => {
    if (!prompt.trim() || prompt.length > 500) return;
    setIsLoading(true);
    try {
      const res = await generateAppConfig(prompt);
      if (res.success) {
        setPrompt("");
        // Optionally toast success
      } else {
        alert("Failed to generate app: " + res.error);
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePin = async (id: number, currentPinned: boolean) => {
    const res = await togglePinGeneratedApp(id, !currentPinned);
    if (!res.success) {
      alert(res.error);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this app?")) {
      await deleteGeneratedApp(id);
    }
  };

  const filteredApps = initialApps.filter(
    app => app.appName.toLowerCase().includes(search.toLowerCase()) || 
           (app.description && app.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-12">
      {/* Header & Builder Section */}
      <section className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Template Builder</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Describe any productivity tool and let AI generate a custom mini application for you.
          </p>
        </div>

        <Card className="shadow-sm border-primary/20 bg-gradient-to-br from-background to-secondary/30">
          <CardContent className="pt-6 space-y-4">
            <div className="relative">
              <Textarea 
                placeholder="Create a habit tracker that tracks habits, streaks, weekly progress, and daily completion."
                className="min-h-[150px] text-base resize-none"
                value={prompt}
                onChange={(e: any) => setPrompt(e.target.value)}
                maxLength={500}
                disabled={isLoading}
              />
              <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
                {prompt.length} / 500
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleGenerate} disabled={isLoading || !prompt.trim()}>
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Generating...
                  </span>
                ) : (
                  "Generate App"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* List Section */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">Your Generated Apps</h2>
          <Input 
            placeholder="Search apps..." 
            className="max-w-xs" 
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
          />
        </div>

        {filteredApps.length === 0 ? (
          <div className="py-20 text-center border rounded-lg bg-card border-dashed">
            <h3 className="text-lg font-medium text-slate-900">No apps found</h3>
            <p className="text-muted-foreground mt-1">Generate your first app above.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredApps.map((app) => (
              <Card key={app.id} className="flex flex-col overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="grid h-10 w-10 place-items-center rounded-lg shadow-sm" style={{ backgroundColor: app.color + "20", color: app.color }}>
                      {/* Using a generic icon if specific Lucide icon rendering isn't mapped properly */}
                      <Settings className="h-5 w-5" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => router.push(`/ai-apps/${app.id}`)}>
                          <ExternalLink className="mr-2 h-4 w-4" /> Open
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handlePin(app.id, app.isPinned)}>
                          {app.isPinned ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}
                          {app.isPinned ? "Remove from Sidebar" : "Add to Sidebar"}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(app.id)}>
                          <Trash className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardTitle className="mt-4">{app.appName}</CardTitle>
                  <CardDescription className="line-clamp-2">{app.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto">
                   <Badge variant="outline" style={{ borderColor: app.color, color: app.color }}>Theme</Badge>
                </CardContent>
                <CardFooter className="pt-0 flex justify-between">
                  <Button variant="outline" size="sm" onClick={() => router.push(`/ai-apps/${app.id}`)}>
                     Open App
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
