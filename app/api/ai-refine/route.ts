import { reserve, UsageError } from "@/features/usage";
import { generationError, generationModels, withModelFallback } from "@/features/gemini";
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

  const body = await request.json().catch(() => null);
  const { text, action } = body ?? {};
  if (typeof text !== "string" || !text.trim() || typeof action !== "string" ||
      !Object.prototype.hasOwnProperty.call(PROMPTS, action)) {
    return NextResponse.json({ error: "Select text and a valid editing action." }, { status: 400 });
  }
  if (text.length > 8000) return NextResponse.json({ error: "Select up to 8000 characters." }, { status: 400 });
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_GEN_AI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Gemini is not configured." }, { status: 503 });

  const denial = await reserve("gemini");
  if (denial) return denial.response();
  try {
    const client = new GoogleGenerativeAI(apiKey);
    const result = await withModelFallback(generationModels(process.env), model =>
      client.getGenerativeModel({ model, generationConfig: { maxOutputTokens: 4096 } }).generateContent(PROMPTS[action] + "\n\n" + text,
        { signal: request.signal, timeout: 25000 }), () => reserve("gemini"));
    const refined = result.response.text().trim();
    if (!refined) return NextResponse.json({ error: "Gemini returned no text. Try again." }, { status: 502 });
    return NextResponse.json({ result: refined });
  } catch (error) {
    if (error instanceof UsageError) return error.response();
    const limited = error instanceof Error && "status" in error && error.status === 429;
    return NextResponse.json({ error: generationError(error, "notes") }, { status: limited ? 429 : 502 });
  }
}
