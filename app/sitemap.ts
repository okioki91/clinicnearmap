import type { MetadataRoute } from 'next';
import { priceGroups } from '../lib/nonpay';
import { SITE_URL } from '../lib/data';
import { DEPT_KEYS, dept } from '../lib/dept';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(dept('eye').FETCHED_AT);
  const paths = ['/', '/eye/stats/openings', '/about', ...(priceGroups().length ? ['/eye/price'] : []), ...priceGroups().map((g) => `/eye/price/${g.key}`), '/policy', '/correction',
    ...DEPT_KEYS.flatMap((k) => { const D = dept(k); return [`/${D.cfg.slug}`, ...D.sidos().map((s) => D.sidoPath(s)), ...D.sgguPages().map(({ sido, sggu }) => D.sgguPath(sido, sggu))]; })];
  return paths.map((p) => ({ url: `${SITE_URL}${p === '/' ? '' : p}`, lastModified, changeFrequency: 'weekly' }));
}
