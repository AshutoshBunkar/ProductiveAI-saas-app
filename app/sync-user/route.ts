import { currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { upsertUserFromClerk } from "@/db/users";

export async function GET(request: Request) {
  const user = await currentUser();

  if (!user) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  await upsertUserFromClerk(user);

  return NextResponse.redirect(new URL("/", request.url));
}
