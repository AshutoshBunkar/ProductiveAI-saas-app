import { aiAllowed } from "@/features/user/ai";
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';


const PROMPTS: Record<string, string> = {
  improve_grammar:
    'Fix all grammar, spelling, and punctuation errors in the following text. Return only the corrected text, no explanations:',
  rephrase:
    'Rephrase the following text in a completely different way while preserving the meaning. Return only the rephrased text:',
  make_shorter:
    'Make the following text more concise and shorter. Keep the key points. Return only the shortened text:',
  make_longer:
    'Expand the following text with more detail, examples, and explanation. Return only the expanded text:',
  simplify:
    'Simplify the following text using simple, clear language that anyone can understand. Return only the simplified text:',
  professional:
    'Rewrite the following text in a professional, business-appropriate tone. Return only the rewritten text:',
  friendly:
    'Rewrite the following text in a warm, friendly, and approachable tone. Return only the rewritten text:',
  formal:
    'Rewrite the following text in a formal, structured, and academic tone. Return only the rewritten text:',
};

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to use this feature.' }, { status: 401 });
  }
  if (!await aiAllowed(userId)) return NextResponse.json({error: "Enable AI in Settings to continue."}, {status: 403});

  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const body = await request.json() as { text?: string; action?: string };
    const { text, action } = body;

    if (!text || !action) {
      return NextResponse.json(
        { error: 'Missing text or action.' },
        { status: 400 }
      );
    }

    const prompt = PROMPTS[action];
    if (!prompt) {
      return NextResponse.json(
        { error: `Unknown action: ${action}` },
        { status: 400 }
      );
    }

    const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-3.5-flash' });
    const result = await model.generateContent(`${prompt}\n\n${text}`);
    const refined = result.response.text().trim();

    return NextResponse.json({ result: refined });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[ai-refine] error:', message);
    return NextResponse.json(
      { error: `AI refinement failed: ${message}` },
      { status: 500 }
    );
  }
}
