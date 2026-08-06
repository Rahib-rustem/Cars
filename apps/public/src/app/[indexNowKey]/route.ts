import { NextResponse } from 'next/server';

/**
 * IndexNow ownership verification file — must be reachable at /{key}.txt and
 * contain exactly the key. Static route segments (login, faq, etc.) always
 * win over this dynamic one, so it only ever handles genuinely unmatched paths.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ indexNowKey: string }> }) {
  const key = process.env.INDEXNOW_KEY?.trim();
  const { indexNowKey } = await params;

  if (!key || indexNowKey !== `${key}.txt`) {
    return new NextResponse('Not found', { status: 404 });
  }

  return new NextResponse(key, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
