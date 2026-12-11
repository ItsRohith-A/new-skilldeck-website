import { cache } from "react";
import { fetchFromBackend } from "./apiProxy";

export interface PatternSummary {
    slug: string;
    title?: string;
}

const PAGE_SIZE = 100; // the listing endpoint caps out here

async function fetchPage(page: number) {
    const queryParams = new URLSearchParams({
        select: "title,slug",
        page: String(page),
        limit: String(PAGE_SIZE),
    });

    const res = await fetchFromBackend("/patterns", {
        queryParams,
        cache: "force-cache",
        next: { tags: ["patterns"] },
    });

    if (!res.ok) {
        console.error(`[patterns] listing page ${page} failed: ${res.status}`);
        return null;
    }
    return res.json();
}

/**
 * Every published pattern, the pages served at /info/<slug>.
 *
 * Used both to prerender those routes and to list them in the sitemap — they
 * were in no sitemap at all, and each one is a legacy landing page that the
 * redirect table now points at, so they need to be crawlable on their own.
 */
export const getAllPatterns = cache(async (): Promise<PatternSummary[]> => {
    try {
        const first = await fetchPage(1);
        if (!first) return [];

        const patterns: PatternSummary[] = [...(first.data || [])];
        const totalPages = first.meta?.pages || 1;

        if (totalPages > 1) {
            for (let p = 2; p <= totalPages; p++) {
                const pageData = await fetchPage(p).catch((err) => {
                    console.error(`[patterns] error fetching page ${p}:`, err);
                    return null;
                });
                if (pageData?.data) patterns.push(...pageData.data);
            }
        }

        return patterns.filter((p) => Boolean(p?.slug));
    } catch (error) {
        console.error("[patterns] failed to build the pattern list:", error);
        return [];
    }
});

/**
 * The patterns hanging off one service, served at /info/<slug>.
 *
 * These are the legacy landing pages the redirect table now points at. They sat
 * in the XML sitemap with no internal link anywhere on the site, so nothing but
 * the sitemap told Google they mattered; the service page they came from is the
 * natural parent to link them from.
 */
export const getPatternsForService = cache(async (serviceSlug: string): Promise<PatternSummary[]> => {
    if (!serviceSlug) return [];

    try {
        const queryParams = new URLSearchParams({
            select: "title,slug",
            patternFor: "service",
            serviceSlug,
            limit: String(PAGE_SIZE),
        });

        const res = await fetchFromBackend("/patterns", {
            queryParams,
            cache: "force-cache",
            next: { tags: ["patterns", `patterns-service-${serviceSlug}`] },
        });

        if (!res.ok) {
            console.error(`[patterns] service listing for ${serviceSlug} failed: ${res.status}`);
            return [];
        }

        const data = await res.json();
        return (data.data || []).filter((p: PatternSummary) => Boolean(p?.slug));
    } catch (error) {
        console.error(`[patterns] failed to list patterns for ${serviceSlug}:`, error);
        return [];
    }
});

/** Patterns fetched at once when checking robots for the sitemap (one request each). */
const ROBOTS_BATCH = 5;

/** Whether a pattern's own SEO lets it be indexed. Unknown (failed lookup) counts as indexable. */
async function isIndexablePattern(slug: string): Promise<boolean> {
    try {
        // Same request and tag as the /info page, so the sitemap reuses its cached copy.
        const res = await fetchFromBackend(`/patterns/${slug}`, {
            next: { tags: [`pattern-${slug}`] },
        });
        if (!res.ok) return true;
        const data = await res.json();
        const robots = String(data?.seo?.metaRobots || "").toLowerCase();
        return !robots.includes("noindex") && !robots.includes("nofollow");
    } catch {
        return true;
    }
}

/**
 * The patterns to list in the sitemap: every published pattern except those whose SEO is set
 * to noindex or nofollow. The pattern list has no robots field, so each one is checked on its
 * own record, which the /info page reads too.
 */
export const getIndexablePatterns = cache(async (): Promise<PatternSummary[]> => {
    const patterns = await getAllPatterns();
    const indexable: PatternSummary[] = [];
    for (let i = 0; i < patterns.length; i += ROBOTS_BATCH) {
        const batch = patterns.slice(i, i + ROBOTS_BATCH);
        const flags = await Promise.all(batch.map((p) => isIndexablePattern(p.slug)));
        indexable.push(...batch.filter((_, j) => flags[j]));
    }
    return indexable;
});
