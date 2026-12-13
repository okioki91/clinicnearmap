import type { MetadataRoute } from 'next';
import { HAS_CLINIC_PAGES, clinicSlugs } from '../lib/clinic';
import { priceGroups } from '../lib/nonpay';
import { SITE_URL } from '../lib/data';
import { DEPT_KEYS, dept } from '../lib/dept';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(dept('eye').FETCHED_AT);
  const paths = ['/', '/eye/stats/openings', '/about', '/making', '/policy', '/correction',
    ...DEPT_KEYS.flatMap((k) => { const D = dept(k); const pg = priceGroups(k); return [`/${D.cfg.slug}`, ...(pg.length ? [`/${D.cfg.slug}/price`, ...pg.map((g) => `/${D.cfg.slug}/price/${g.key}`)] : []), ...D.sidos().map((s) => D.sidoPath(s)), ...D.sgguPages().map(({ sido, sggu }) => D.sgguPath(sido, sggu)), ...(HAS_CLINIC_PAGES.includes(k) ? clinicSlugs(k).map((x) => `/${D.cfg.slug}/clinic/${x}`) : [])]; })];
  return paths.map((p) => ({ url: `${SITE_URL}${p === '/' ? '' : p}`, lastModified, changeFrequency: 'weekly' }));
}
