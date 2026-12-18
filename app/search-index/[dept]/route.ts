import { DEPT_KEYS, dept } from '../../../lib/dept';
import { deptBySlug, searchIndex } from '../../../lib/search';

// 배포할 때 진료과마다 한 번 만들어 두고 그대로 내준다 (메인 검색창용).
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => DEPT_KEYS.map((k) => ({ dept: `${dept(k).cfg.slug}.json` }));

export async function GET(_: Request, { params }: { params: Promise<{ dept: string }> }) {
  const k = deptBySlug((await params).dept.replace(/\.json$/, ''));
  if (!k) return new Response('not found', { status: 404 });
  return Response.json(searchIndex(k), { headers: { 'X-Robots-Tag': 'noindex' } });
}
