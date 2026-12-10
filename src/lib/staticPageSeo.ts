import type { Metadata } from 'next';
import { fetchFromBackend } from './apiProxy';

/*
 * SEO for pages built in this site's code (home, about us, contact us...), set in the CMS as
 * custom pages under Page SEO > Meta Tags. One GET /seo-pages?path=<path> per page (404 when
 * the page has no SEO there); any field filled in there replaces the page's own.
 *
 * Cached five minutes and tagged `seo-pages`; when a custom page's SEO changes the CMS calls
 * /api/revalidate with type "seo-page" and tags ["seo-pages"].
 *
 * Any failure (404, 403, 429, 5xx, network) falls back to the page's own metadata: SEO must
 * never take a page down.
 */

interface StaticPageSeo {
    path: string;
    metaTitle?: string;
    metaDescription?: string;
    metaRobots?: string;
    keywords?: string[];
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    canonicalUrl?: string;
}

export async function getStaticPageSeo(path: string): Promise<StaticPageSeo | null> {
    try {
        const res = await fetchFromBackend('/seo-pages', {
            queryParams: new URLSearchParams({ path }),
            next: { revalidate: 300, tags: ['seo-pages'] },
        });
        if (!res.ok) return null;
        const body = await res.json().catch(() => null);
        return body?.data ?? body ?? null;
    } catch {
        return null;
    }
}

/** The page's own metadata with any field set in the CMS laid over it. */
export async function withStaticPageSeo(path: string, base: Metadata): Promise<Metadata> {
    const seo = await getStaticPageSeo(path);
    if (!seo) return base;

    const title = seo.metaTitle || undefined;
    const description = seo.metaDescription || undefined;
    const ogTitle = seo.ogTitle || title;
    const ogDescription = seo.ogDescription || description;

    return {
        ...base,
        ...(title ? { title } : {}),
        ...(description ? { description } : {}),
        ...(seo.keywords?.length ? { keywords: seo.keywords } : {}),
        ...(seo.metaRobots ? { robots: seo.metaRobots } : {}),
        ...(seo.canonicalUrl ? { alternates: { ...base.alternates, canonical: seo.canonicalUrl } } : {}),
        // Only when there is something to set: an openGraph/twitter key here replaces the layout's whole block.
        ...(base.openGraph || seo.ogTitle || seo.ogDescription || seo.ogImage
            ? {
                  openGraph: {
                      ...base.openGraph,
                      ...(ogTitle ? { title: ogTitle } : {}),
                      ...(ogDescription ? { description: ogDescription } : {}),
                      ...(seo.ogImage ? { images: [{ url: seo.ogImage }] } : {}),
                  },
              }
            : {}),
        ...(base.twitter || seo.ogTitle || seo.ogDescription || seo.ogImage
            ? {
                  twitter: {
                      ...base.twitter,
                      ...(ogTitle ? { title: ogTitle } : {}),
                      ...(ogDescription ? { description: ogDescription } : {}),
                      ...(seo.ogImage ? { images: [seo.ogImage] } : {}),
                  },
              }
            : {}),
    };
}
