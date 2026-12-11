import { csvName, group, sgguPages, toCsv } from '../../../lib/data';

export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() {
  return sgguPages().map(({ sido, sggu }) => ({ file: csvName(sido, sggu) }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const f = sgguPages().find(({ sido, sggu }) => csvName(sido, sggu) === file);
  if (!f) return new Response('Not found', { status: 404 });
  const g = group(f.sggu.items);
  return new Response(toCsv([...g.eye, ...g.hospital, ...g.other]), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${file}"` },
  });
}
