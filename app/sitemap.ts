import type { MetadataRoute } from 'next';
import { FETCHED_AT, SITE_URL, sgguPages, sgguPath, sidos } from '../lib/data';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(FETCHED_AT);
  const paths = ['/', '/eye', '/eye/stats/openings', '/about', '/policy', '/correction', ...sidos().map((s) => `/eye/${s.slug}`), ...sgguPages().map(({ sido, sggu }) => sgguPath(sido, sggu))];
  return paths.map((p) => ({ url: `${SITE_URL}${p === '/' ? '' : p}`, lastModified, changeFrequency: 'weekly' }));
}
