"use server";

import { GoogleGenerativeAI, Schema, SchemaType } from "@google/generative-ai";
import { db } from "@/db";
import { generatedApps, users } from "@/db/schema";
import { auth } from "@clerk/nextjs/server";
import { eq, desc, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.GOOGLE_GEN_AI_API_KEY || "");

// Ensure user is authenticated and get internal user ID
async function getInternalUserId() {
  const { userId: clerkId } = await auth();
  if (!clerkId) throw new Error("Unauthorized");
  
  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) throw new Error("User not found");
  
  return user.id;
}

const responseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    appName: { type: SchemaType.STRING },
    description: { type: SchemaType.STRING },
    icon: { type: SchemaType.STRING },
    color: { type: SchemaType.STRING },
    layout: { type: SchemaType.STRING },
    sections: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          type: { type: SchemaType.STRING },
          title: { type: SchemaType.STRING },
          columns: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          rows: { type: SchemaType.ARRAY, items: { type: SchemaType.OBJECT, properties: {} } }
        },
        required: ["id", "type", "title"]
      }
    },
    actions: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          label: { type: SchemaType.STRING },
          type: { type: SchemaType.STRING }
        },
        required: ["label", "type"]
      }
    },
    sampleData: { type: SchemaType.ARRAY, items: { type: SchemaType.OBJECT, properties: {} } }
  },
  required: ["appName", "description", "icon", "color", "layout", "sections", "actions", "sampleData"]
};

export async function generateAppConfig(prompt: string) {
  try {
    const internalUserId = await getInternalUserId();

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: responseSchema as Schema,
      }
    });

    const systemInstruction = `You are an AI that generates productivity mini-apps.
Generate a valid JSON configuration for a single-page app based on the user's prompt.
Sections can be: "stats", "table", "checklist", "form", "notes", "calendar-placeholder", "charts-placeholder", "kanban-placeholder", "card-grid".
Icons should be standard Lucide icon names like "Flame", "Book", "CheckSquare", "DollarSign", "List", "LayoutDashboard", etc.
Colors should be valid CSS hex codes.`;

    const result = await model.generateContent(systemInstruction + "\n\nUser prompt: " + prompt);
    const jsonText = result.response.text();
    const parsed = JSON.parse(jsonText);

    // Save to DB
    const [insertedApp] = await db.insert(generatedApps).values({
      userId: internalUserId,
      appName: parsed.appName,
      description: parsed.description,
      icon: parsed.icon,
      color: parsed.color,
      jsonConfig: parsed,
    }).returning();

    revalidatePath("/ai-template-builder");
    revalidatePath("/"); // for sidebar

    return { success: true, app: insertedApp };
  } catch (error: any) {
    console.error("Error generating app:", error);
    return { success: false, error: error.message };
  }
}

export async function getGeneratedApps() {
  try {
    const internalUserId = await getInternalUserId();
    const apps = await db.query.generatedApps.findMany({
      where: eq(generatedApps.userId, internalUserId),
      orderBy: [desc(generatedApps.createdAt)],
    });
    return { success: true, apps };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getGeneratedApp(id: number) {
  try {
    const internalUserId = await getInternalUserId();
    const app = await db.query.generatedApps.findFirst({
      where: and(eq(generatedApps.id, id), eq(generatedApps.userId, internalUserId)),
    });
    if (!app) throw new Error("App not found");
    return { success: true, app };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function togglePinGeneratedApp(id: number, isPinned: boolean) {
  try {
    const internalUserId = await getInternalUserId();
    
    // Check limit if pinning
    if (isPinned) {
      const pinnedCount = await db.query.generatedApps.findMany({
        where: and(eq(generatedApps.userId, internalUserId), eq(generatedApps.isPinned, true))
      });
      if (pinnedCount.length >= 3) {
        throw new Error("Maximum of 3 AI apps can be added to the sidebar.");
      }
    }

    await db.update(generatedApps)
      .set({ isPinned, updatedAt: new Date() })
      .where(and(eq(generatedApps.id, id), eq(generatedApps.userId, internalUserId)));
    
    revalidatePath("/ai-template-builder");
    revalidatePath("/"); 
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteGeneratedApp(id: number) {
  try {
    const internalUserId = await getInternalUserId();
    await db.delete(generatedApps)
      .where(and(eq(generatedApps.id, id), eq(generatedApps.userId, internalUserId)));
    
    revalidatePath("/ai-template-builder");
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateGeneratedApp(id: number, data: { appName?: string; description?: string; icon?: string; color?: string; jsonConfig?: any }) {
  try {
     const internalUserId = await getInternalUserId();
     await db.update(generatedApps).set({
       ...data,
       updatedAt: new Date()
     }).where(and(eq(generatedApps.id, id), eq(generatedApps.userId, internalUserId)));

     revalidatePath("/ai-template-builder");
     revalidatePath(`/ai-apps/${id}`);
     revalidatePath("/");
     return { success: true };
  } catch(error: any) {
     return { success: false, error: error.message };
  }
}
