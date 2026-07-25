import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

/**
 * On-demand ISR invalidation for admin/publish hooks.
 * POST /api/revalidate?secret=…&path=/cars/…&tag=cars
 * Supports repeated `path` / `tag` query params.
 */
export async function POST(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get('secret');

  if (!secret || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const paths = request.nextUrl.searchParams.getAll('path').filter(Boolean);
  const tags = request.nextUrl.searchParams.getAll('tag').filter(Boolean);

  for (const path of paths) {
    revalidatePath(path);
  }
  for (const tag of tags) {
    revalidateTag(tag);
  }

  return NextResponse.json({
    ok: true,
    revalidated: { paths, tags },
    at: new Date().toISOString(),
  });
}
