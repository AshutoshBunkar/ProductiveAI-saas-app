import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { users, userSettings } from "@/db/schema";

export async function GET(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const [dbUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkId, clerkUser.id))
      .limit(1);

    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    const [settings] = await db
      .select({ subscriptionPlan: userSettings.subscriptionPlan })
      .from(userSettings)
      .where(eq(userSettings.userId, dbUser.id))
      .limit(1);

    return NextResponse.json({
      plan: settings?.subscriptionPlan || "free"
    });
  } catch (error) {
    console.error("[BILLING_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { plan, cycle } = body;

    if (!plan) return new NextResponse("Plan is required", { status: 400 });

    const [dbUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkId, clerkUser.id))
      .limit(1);

    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Mock billing action - simply update DB directly
    const [settings] = await db
      .select({ id: userSettings.id })
      .from(userSettings)
      .where(eq(userSettings.userId, dbUser.id))
      .limit(1);

    const renewalDate = new Date();
    if (cycle === "yearly") {
      renewalDate.setFullYear(renewalDate.getFullYear() + 1);
    } else {
      renewalDate.setMonth(renewalDate.getMonth() + 1);
    }

    if (settings) {
      await db
        .update(userSettings)
        .set({
          subscriptionPlan: plan,
          subscriptionStatus: "active",
          subscriptionRenewalDate: renewalDate,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, dbUser.id));
    } else {
      await db.insert(userSettings).values({
        userId: dbUser.id,
        subscriptionPlan: plan,
        subscriptionStatus: "active",
        subscriptionRenewalDate: renewalDate,
      });
    }

    return NextResponse.json({ success: true, plan });
  } catch (error) {
    console.error("[BILLING_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
