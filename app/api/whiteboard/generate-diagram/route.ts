import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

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
6. Ensure the diagram is logical, containing 5-15 nodes. All nodes should connect properly.
7. Return ONLY valid JSON. Do not include markdown code blocks.`;

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to use this feature.' }, { status: 401 });
  }

  try {
    const { prompt, diagramType } = await req.json();

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured' },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const result = await model.generateContent([
      { text: systemPrompt },
      { text: `Generate a structured diagram of type "${diagramType || 'flowchart'}" for the following prompt: "${prompt}"` },
    ]);

    const responseText = result.response.text();
    if (!responseText) {
      throw new Error('Empty response from AI model');
    }

    const json = JSON.parse(responseText.trim());
    return NextResponse.json(json);
  } catch (error) {
    console.error('Error generating diagram:', error);
    return NextResponse.json(
      { error: 'Failed to generate diagram' },
      { status: 500 }
    );
  }
}
