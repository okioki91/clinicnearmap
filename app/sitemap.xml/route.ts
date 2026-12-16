import { SITE_URL } from '../../lib/data';
import { sitemapModified, sitemapNames } from '../../lib/sitemap';

// 사이트맵 색인: 공통 페이지와 진료과별 사이트맵 파일을 가리킨다 (주소가 많아 한 파일에 담지 않는다)
export const dynamic = 'force-static';

export function GET() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapNames()
    .map((n) => `<sitemap><loc>${SITE_URL}/sitemaps/${n}.xml</loc><lastmod>${sitemapModified()}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
