import { Glass } from "@/app/components/Glass";
import { getPage } from "@/features/spaces/actions";
import { PageEditor } from "@/features/spaces/components/PageEditor";
import AppShell from "@/app/components/AppShell";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default async function EditorPage({ params }: { params: Promise<{ spaceId: string, pageId: string }> }) {
  const { spaceId, pageId } = await params;

  if (!/^\d+$/.test(pageId) || !/^\d+$/.test(spaceId)) notFound();
  const page = await getPage(Number(pageId));
  if (!page || page.spaceId !== Number(spaceId)) notFound();

  return (
    <AppShell>
      <div role="main" className="space-view flex min-h-0 flex-1 flex-col max-w-5xl mx-auto w-full">
        {/* Breadcrumb */}
        <div className="glass-host editor-bar relative flex items-center gap-2 text-sm text-foreground font-medium rounded-full min-h-14 px-5">
          <Glass />
          <Link href="/pages-spaces" className="shrink-0 hover:underline">ALL SPACES</Link>
          <ChevronRight size={14} />
          <Link href={`/pages-spaces/${spaceId}`} className="truncate border-l-4 pl-2 hover:underline" style={{ borderLeftColor: page.space.color }}>
            {page.space.name.toUpperCase()}
          </Link>
        </div>

        <PageEditor
          key={page.id}
          pageId={page.id}
          initialTitle={page.title}
          initialContent={page.content}
          initialUpdatedAt={page.updatedAt.getTime()}
          archived={page.isArchived || page.space.isArchived}
        />
      </div>
    </AppShell>
  );
}
