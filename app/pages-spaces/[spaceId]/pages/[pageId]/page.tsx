import { getPage } from "@/features/spaces/actions";
import { PageEditor } from "@/features/spaces/components/PageEditor";
import AppShell from "@/app/components/AppShell";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default async function EditorPage({ params }: { params: Promise<{ spaceId: string, pageId: string }> }) {
  const { spaceId, pageId } = await params;

  try {
    const page = await getPage(parseInt(pageId, 10));

    // Ensure page belongs to space
    if (page.spaceId !== parseInt(spaceId, 10)) {
      notFound();
    }

    return (
      <AppShell>
        <div className="flex flex-col h-full bg-gray-50/30 p-6 md:p-10 max-w-5xl mx-auto w-full">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-2 font-medium">
            <Link href="/pages-spaces" className="hover:text-purple-600 transition-colors">ALL SPACES</Link>
            <ChevronRight size={14} />
            <Link href={`/pages-spaces/${spaceId}`} className="hover:text-purple-600 transition-colors" style={{ color: page.space.color }}>
              {page.space.name.toUpperCase()}
            </Link>
            <ChevronRight size={14} />
            <span className="text-gray-900">{page.title}</span>
          </div>

          <PageEditor 
            pageId={page.id} 
            initialTitle={page.title} 
            initialContent={page.content} 
          />
        </div>
      </AppShell>
    );
  } catch (error) {
    console.error(error);
    notFound();
  }
}
