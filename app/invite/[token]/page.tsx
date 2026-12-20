import AccountScene from "@/app/components/AccountScene";
// ─── Invite Accept Page ───────────────────────────────────────────────────────
// /invite/[token] — accepts a board collaboration invite.

import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: Props) {
  const { userId } = await auth();
  const { token } = await params;

  if (!userId) {
    redirect(`/sign-in?redirect_url=/invite/${token}`);
  }

  return (
    <AccountScene>
      <InviteAcceptor key={token} token={token} />
    </AccountScene>
  );
}

// Client component handles the accept POST
import InviteAcceptor from "./InviteAcceptor";
