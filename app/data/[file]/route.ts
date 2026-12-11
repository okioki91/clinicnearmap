import { seoulGus, group, toCsv } from '../../../lib/data';

export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() {
  return seoulGus().map((g) => ({ file: `eye-seoul-${g.slug}.csv` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const gu = seoulGus().find((g) => file === `eye-seoul-${g.slug}.csv`);
  if (!gu) return new Response('Not found', { status: 404 });
  const g = group(gu.items);
  return new Response(toCsv([...g.eye, ...g.hospital, ...g.other]), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${file}"` },
  });
}
