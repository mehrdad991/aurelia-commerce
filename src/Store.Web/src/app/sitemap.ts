import type { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const apiOrigin = process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:5050';

  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/products',
    '/categories',
    '/brands',
    '/blog',
    '/about',
    '/contact',
    '/faq',
    '/privacy',
    '/terms',
    '/returns',
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: route === '' ? 1 : 0.8,
  }));

  try {
    const [prodRes, catRes, brandRes, blogRes] = await Promise.all([
      fetch(`${apiOrigin}/api/products?pageSize=60`, { next: { revalidate: 300 } }),
      fetch(`${apiOrigin}/api/categories`, { next: { revalidate: 300 } }),
      fetch(`${apiOrigin}/api/brands`, { next: { revalidate: 300 } }),
      fetch(`${apiOrigin}/api/blog/posts?pageSize=30`, { next: { revalidate: 300 } }),
    ]);

    const dynamicEntries: MetadataRoute.Sitemap = [];

    if (prodRes.ok) {
      const prodData = await prodRes.json();
      for (const p of prodData.items || []) {
        dynamicEntries.push({
          url: `${siteUrl}/products/${p.slug}`,
          lastModified: new Date(p.createdAt || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.9,
        });
      }
    }

    if (catRes.ok) {
      const cats = await catRes.json();
      for (const c of cats || []) {
        dynamicEntries.push({
          url: `${siteUrl}/categories/${c.slug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
    }

    if (brandRes.ok) {
      const brands = await brandRes.json();
      for (const b of brands || []) {
        dynamicEntries.push({
          url: `${siteUrl}/brands/${b.slug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
    }

    if (blogRes.ok) {
      const postsData = await blogRes.json();
      for (const post of postsData.items || []) {
        dynamicEntries.push({
          url: `${siteUrl}/blog/${post.slug}`,
          lastModified: new Date(post.publishedAt || Date.now()),
          changeFrequency: 'monthly',
          priority: 0.6,
        });
      }
    }

    return [...staticRoutes, ...dynamicEntries];
  } catch {
    return staticRoutes;
  }
}
