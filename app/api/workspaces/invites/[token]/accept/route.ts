import { acceptWorkspaceInvite } from "../../../acceptInvite";

export async function POST(_: Request, { params }: { params: Promise<{ token: string }> }) {
  return acceptWorkspaceInvite((await params).token);
}
