import { getSpaces } from "@/features/spaces/actions";
import { SpacesList } from "@/features/spaces/components/SpacesList";
import AppShell from "@/app/components/AppShell";

export default async function SpacesPage() {
  const spaces = await getSpaces();

  return (
    <AppShell>
      <SpacesList initialSpaces={spaces} />
    </AppShell>
  );
}
