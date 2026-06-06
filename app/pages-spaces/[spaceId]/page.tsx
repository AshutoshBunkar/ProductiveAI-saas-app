import { getSpaceWithPages } from "@/features/spaces/actions";
import { SpaceDetail } from "@/features/spaces/components/SpaceDetail";
import AppShell from "@/app/components/AppShell";
import { notFound } from "next/navigation";

export default async function SpacePage({ params }: { params: Promise<{ spaceId: string }> }) {
  const { spaceId } = await params;
  
  try {
    const { space, pages } = await getSpaceWithPages(parseInt(spaceId, 10));

    return (
      <AppShell>
        <SpaceDetail space={space} pages={pages} />
      </AppShell>
    );
  } catch (error) {
    console.error(error);
    notFound();
  }
}
