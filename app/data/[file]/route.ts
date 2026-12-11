import { toCsv } from '../../../lib/data';
import { DEPT_KEYS, dept } from '../../../lib/dept';

export const dynamic = 'force-static';
export const dynamicParams = false;
const files = () => DEPT_KEYS.flatMap((k) => dept(k).sgguPages().map(({ sido, sggu }) => ({ k, sggu, file: dept(k).csvName(sido, sggu) })));
export function generateStaticParams() {
  return files().map(({ file }) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const f = files().find((x) => x.file === file);
  if (!f) return new Response('Not found', { status: 404 });
  const g = dept(f.k).group(f.sggu.items);
  return new Response(toCsv([...g.main, ...g.hospital, ...g.other]), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${file}"` },
  });
}
