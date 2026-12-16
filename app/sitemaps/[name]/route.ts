import { SITE_URL } from '../../../lib/data';
import { sitemapModified, sitemapNames, sitemapPaths } from '../../../lib/sitemap';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => sitemapNames().map((n) => ({ name: `${n}.xml` }));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const paths = sitemapPaths((await params).name.replace(/\.xml$/, ''));
  if (!paths) return new Response('Not found', { status: 404 });
  const mod = sitemapModified();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `<url><loc>${SITE_URL}${p === '/' ? '' : p}</loc><lastmod>${mod}</lastmod><changefreq>weekly</changefreq></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
