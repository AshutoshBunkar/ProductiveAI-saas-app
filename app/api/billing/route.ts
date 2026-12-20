import { currentActor } from "@/db/access";
import { plan } from "@/app/settings/preferences";

// Historical plan flags came from a mock checkout and are not billing records.
export async function GET() {
  if (!await currentActor()) return new Response("Unauthorized", {status: 401});
  return Response.json(plan, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST() {
  if (!await currentActor()) return new Response("Unauthorized", {status: 401});
  return Response.json({error: "Paid plans are unavailable."}, {status: 405, headers: {Allow: "GET, HEAD"}});
}
