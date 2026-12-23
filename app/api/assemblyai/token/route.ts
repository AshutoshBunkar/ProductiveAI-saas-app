import { reserve } from "@/features/usage";
import { aiAllowed } from "@/features/user/ai";
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

/**
 * GET /api/assemblyai/token
 *
 * Mints a short-lived AssemblyAI streaming token so the browser
 * can open a WebSocket directly without exposing the API key.
 *
 * Auth header is the raw key — no "Bearer" prefix (Universal Streaming rule).
 * Open the socket immediately. Each session requests a fresh token.
 */
export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to use this feature.' }, { status: 401 });
  }
  if (!await aiAllowed(userId)) return NextResponse.json({error: "Enable AI in Settings to continue."}, {status: 403});

  const apiKey = process.env.ASSEMBLYAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'ASSEMBLYAI_API_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  const denial = await reserve("assemblyai");
  if (denial) return denial.response();

  try {
    const res = await fetch(
      'https://token.assemblyai.com/v1/token',
      {
        method: 'POST',
        body: JSON.stringify({ product: 'streaming', expires_in_seconds: 5, max_session_duration_seconds: 120 }),
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          authorization: apiKey, // raw key, no "Bearer"
        },
      }
    );

    if (!res.ok) {
      console.error('[assemblyai/token] upstream error:', res.status);
      return NextResponse.json(
        { error: `AssemblyAI token request failed: ${res.status}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    if (typeof data?.token !== 'string' || !data.token.trim()) {
      return NextResponse.json({ error: 'Invalid voice token response.' }, { status: 502 });
    }
    return NextResponse.json({ token: data.token }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (err) {
    console.error('[assemblyai/token] fetch error:', err);
    return NextResponse.json(
      { error: 'Failed to reach AssemblyAI token endpoint.' },
      { status: 502 }
    );
  }
}
