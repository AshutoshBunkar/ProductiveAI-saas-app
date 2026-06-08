import { NextResponse } from 'next/server';

/**
 * GET /api/assemblyai/agent-token
 *
 * Mints a short-lived, single-use AssemblyAI streaming token for the Voice Agent API.
 * This allows the browser to open a WebSocket directly to the agents endpoint
 * without exposing the API key.
 *
 * Auth header for Voice Agent requires "Bearer" prefix (unlike STT).
 * Token expires in 300 s (5 minutes) for fetching.
 */
export async function GET() {
  const apiKey = process.env.ASSEMBLYAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'ASSEMBLYAI_API_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  try {
    const res = await fetch(
      'https://agents.assemblyai.com/v1/token?expires_in_seconds=300&max_session_duration_seconds=8640',
      {
        method: 'GET',
        headers: {
          authorization: `Bearer ${apiKey}`, // Voice Agent API requires Bearer
        },
      }
    );

    if (!res.ok) {
      const body = await res.text();
      console.error('[assemblyai/agent-token] upstream error:', res.status, body);
      return NextResponse.json(
        { error: `AssemblyAI token request failed: ${res.status}` },
        { status: res.status }
      );
    }

    const data = (await res.json()) as { token: string };
    return NextResponse.json({ token: data.token });
  } catch (err) {
    console.error('[assemblyai/agent-token] fetch error:', err);
    return NextResponse.json(
      { error: 'Failed to reach AssemblyAI token endpoint.' },
      { status: 502 }
    );
  }
}
