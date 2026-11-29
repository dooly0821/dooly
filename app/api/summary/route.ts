import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const reply = (body: object, status: number) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  const access = process.env.AI_SUMMARY_ACCESS_TOKEN;
  const model = process.env.GEMINI_MODEL;
  if (!key || !access || access.length < 32 || !model || !/^[a-zA-Z0-9._-]+$/.test(model))
    return reply({ error: 'AI summary is not configured.' }, 503);

  const expected = Buffer.from('Bearer ' + access);
  const received = Buffer.from(request.headers.get('authorization') || '');
  if (expected.length !== received.length || !timingSafeEqual(expected, received))
    return reply({ error: 'Unauthorized.' }, 401);

  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return reply({ error: 'Invalid content type.' }, 415);

  try {
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: 'Invalid request.' }, 400);
    const decoder = new TextDecoder();
    let raw = '';
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 96000) {
        await reader.cancel();
        return reply({ error: 'Request too large.' }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    const { conversation } = JSON.parse(raw);
    if (typeof conversation !== 'string' || !conversation.trim() || conversation.length > 20000)
      return reply({ error: 'Invalid conversation.' }, 400);

    const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: '너는 수석 디자이너의 AI 비서야. 제공된 대화 내용만 세련되게 요약해줘.' }] },
        contents: [{ role: 'user', parts: [{ text: conversation }] }],
        generationConfig: { maxOutputTokens: 1024 }
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000)
    });
    if (!result.ok) return reply({ error: 'AI provider unavailable.' }, 502);
    const data = await result.json();
    const text = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || '').join('') || '';
    if (!text) return reply({ error: 'No summary returned.' }, 502);
    return reply({ text }, 200);
  } catch {
    return reply({ error: 'Unable to generate summary.' }, 400);
  }
}
