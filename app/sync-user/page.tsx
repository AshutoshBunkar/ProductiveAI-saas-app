import AccountScene from "@/app/components/AccountScene";
import { redirect } from "next/navigation";
import { destination } from "../components/authPaths";
import { syncAccount } from "./sync";
import SyncRecovery from "./SyncRecovery";

type Params = Promise<{ next?: string; refreshed?: string }>;

export default async function SyncUserPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const next = destination(params.next);
  const problem = await syncAccount();
  if (!problem) redirect(next);

  return <AccountScene><SyncRecovery problem={problem} next={next} refreshed={params.refreshed === "1"} /></AccountScene>;
}
