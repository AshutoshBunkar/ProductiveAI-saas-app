import { getSpaceWithPages } from "@/features/spaces/actions";
import { SpaceDetail } from "@/features/spaces/components/SpaceDetail";
import AppShell from "@/app/components/AppShell";
import { notFound } from "next/navigation";

export default async function SpacePage({ params }: { params: Promise<{ spaceId: string }> }) {
  const { spaceId } = await params;
  
  if (!/^\d+$/.test(spaceId)) notFound();
  const { space, pages } = await getSpaceWithPages(Number(spaceId)).catch((error) => {
    console.error(error);
    notFound();
  });

  return (
    <AppShell>
      <SpaceDetail space={space} pages={pages} />
    </AppShell>
  );
}
