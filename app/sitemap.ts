import type { MetadataRoute } from 'next';
import { priceGroups } from '../lib/nonpay';
import { FETCHED_AT, SITE_URL, sgguPages, sgguPath, sidos } from '../lib/data';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(FETCHED_AT);
  const paths = ['/', '/eye', '/eye/stats/openings', '/about', ...(priceGroups().length ? ['/eye/price'] : []), ...priceGroups().map((g) => `/eye/price/${g.key}`), '/policy', '/correction', ...sidos().map((s) => `/eye/${s.slug}`), ...sgguPages().map(({ sido, sggu }) => sgguPath(sido, sggu))];
  return paths.map((p) => ({ url: `${SITE_URL}${p === '/' ? '' : p}`, lastModified, changeFrequency: 'weekly' }));
}
