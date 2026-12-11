import type { MetadataRoute } from 'next';
import { FETCHED_AT, SITE_URL, seoulGus } from '../lib/data';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(FETCHED_AT);
  const paths = ['/', '/eye', '/eye/seoul', '/eye/stats/openings', '/about', ...seoulGus().map((g) => `/eye/seoul/${g.slug}`)];
  return paths.map((p) => ({ url: `${SITE_URL}${p === '/' ? '' : p}`, lastModified, changeFrequency: 'weekly' }));
}
