import { reserve, UsageError } from "@/features/usage";
import { generationError, generationModels, withModelFallback } from "@/features/gemini";
import { aiAllowed } from "@/features/user/ai";
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

import { diagramRequest, diagramSchema } from "@/features/whiteboard/diagram";

const systemPrompt = `You are a professional software architect and visual process designer.
Your task is to analyze the user's request and generate a structured layout-free diagram.
You must return a JSON object following this format:
{
  "title": "A descriptive title for the diagram",
  "nodes": [
    {
      "id": "string",
      "label": "Brief label (2-4 words)",
      "type": "rectangle" | "circle" | "diamond" | "sticky",
      "color": "pastel hex code (must be one of: #fef08a, #bbf7d0, #bfdbfe, #fbcfe8, #fed7aa, #ddd6fe, #e2e8f0)",
      "description": "Optional details"
    }
  ],
  "edges": [
    {
      "from": "node-id-1",
      "to": "node-id-2",
      "label": "Optional label like 'Yes', 'No', 'Success'"
    }
  ]
}

Rules:
1. "circle": Use ONLY for Start, End, or Terminal states.
2. "diamond": Use ONLY for decisions, branch conditions, or options.
3. "sticky": Use for annotations, notes, comments, or human callouts.
4. "rectangle": Use for all standard processes, database tasks, or system components.
5. Colors:
   - Yellow sticky/note: #fef08a
   - Green (success/start): #bbf7d0
   - Blue (processing/standard): #bfdbfe
   - Pink (user actions): #fbcfe8
   - Orange (warnings/external): #fed7aa
   - Purple (internal services): #ddd6fe
   - Slate (helpers/outputs): #e2e8f0
6. Ensure the diagram is logical, containing 2-15 uniquely identified nodes and 1-30 edges. Connect all nodes. Use existing IDs only, no self loops. Limit node labels to 48 characters and edge labels to 32.
7. Return ONLY valid JSON. Do not include markdown code blocks.`;

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to use this feature.' }, { status: 401 });
  }
  if (!await aiAllowed(userId)) return NextResponse.json({error: "Enable AI in Settings to continue."}, {status: 403});

  const parsed = diagramRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a diagram type and enter 1 to 2000 characters." }, { status: 400 });
  }
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_GEN_AI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Gemini is not configured." }, { status: 503 });

  const { prompt, diagramType } = parsed.data;
  const instructions = {
    flowchart: "Show decisions as diamonds and label each branch.",
    process: "Show ordered process steps from start to finish.",
    mindmap: "Use one central topic and outward branches from parent to child.",
    architecture: "Show system components and label the data moving between them.",
  };
  const denial = await reserve("gemini");
  if (denial) return denial.response();
  try {
    const client = new GoogleGenerativeAI(apiKey);
    const result = await withModelFallback(generationModels(process.env), model => client.getGenerativeModel({
      model,
      systemInstruction: systemPrompt + "\n" + instructions[diagramType],
      generationConfig: { maxOutputTokens: 4096, responseMimeType: "application/json" },
    }).generateContent(prompt, { signal: req.signal, timeout: 25000 }), () => reserve("gemini"));
    const diagram = diagramSchema.safeParse(JSON.parse(result.response.text()));
    if (diagram.success) return NextResponse.json(diagram.data);
  } catch (error) {
    if (error instanceof UsageError) return error.response();
    if (!(error instanceof SyntaxError)) {
      const limited = error instanceof Error && "status" in error && error.status === 429;
      return NextResponse.json({ error: generationError(error, "whiteboard") }, { status: limited ? 429 : 502 });
    }
  }
  return NextResponse.json({ error: "Gemini returned an incomplete diagram. Try a simpler description." }, { status: 502 });
}
