"use client";

import { InlineActivity } from "@/app/components/Loading";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderOpen, ArrowRight } from "lucide-react";
import AppShell from "@/app/components/AppShell";

export default function CreateWorkspacePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFailed(false);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug }),
      });
      if (res.ok) {
        // Redirect to dashboard or workspace settings
        router.push("/");
      } else {
        setFailed(true);
      }
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="account-view grid place-items-center">
        <div className="account-card w-full max-w-md">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">
              <FolderOpen className="h-6 w-6" />
            </div>
            <h1 className="workspace-title">Create workspace</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Members can see and edit workspace content. Personal items and AI chats stay private. Invite teammates from Workspace settings.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium">
                Workspace Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, ""));
                }}
                className="account-field mt-1 block w-full"
                placeholder="Acme Corp"
              />
            </div>

            <div>
              <label htmlFor="slug" className="block text-sm font-medium">
                Workspace slug
              </label>
              <div>
                <input
                  type="text"
                  id="slug"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="account-field mt-1 block w-full"
                  placeholder="acme-corp"
                />
              </div>
            </div>

            {failed && <p role="alert" className="account-error text-sm">Could not create the workspace. Please try again.</p>}
            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting || !name || !slug}
                className="account-primary w-full"
              >
                {isSubmitting ? <InlineActivity label="Creating" /> : "Create workspace"}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
