import CourseHero from "@/components/category/courses/CourseHero";
import CourseAccordionSection from "@/components/category/courses/overview/CourseAccordionSection";
import CourseOverview from "@/components/category/courses/overview/CourseOverview";
// City URLs render the shared course body client-side, behind a user gesture,
// so only what is unique to the location lands in their HTML.
import CourseOverviewGated from "@/components/category/courses/overview/CourseOverviewGated";
// INTERNAL-LINKS-DISABLED: restore with the internal links. See docs/internal-links-disabled.md
// import CourseRelatedLinks from "@/components/category/courses/overview/CourseRelatedLinks";
import TopPartnersSection from "@/components/category/courses/overview/TopPartnersClientWrapper";
import Footer from "@/components/shared/Footer";
import MainNav from "@/components/shared/Navbar";
import { SchedulesProvider } from "@/context/SchedulesContext";
import { fetchFromBackend } from "@/lib/apiProxy";
import { env } from "@/lib/env";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { redirectOrNotFound } from "@/lib/redirects";
import { buildCanonical } from "@/lib/canonical";
import RelatedLinksPlaceholder from "@/components/category/courses/overview/RelatedLinksPlaceholder";

const STATIC_ASSET_PATTERNS = [
    /^\/_next\//,
    /^\/api\//,
    /\.(ico|png|jpg|jpeg|gif|svg|webp|css|js|map|txt|xml|json)$/i,
    /favicon\.ico$/,
    /robots\.txt$/,
    /sitemap.*\.xml$/
];

function isStaticAsset(slug: string): boolean {
    return STATIC_ASSET_PATTERNS.some(pattern => pattern.test(slug) || pattern.test(`/${slug}`));
}

export function formatLocation(slug: string): string {
    return slug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/**
 * Course detail pages are prerendered from the published course list.
 *
 * This used to read /courses/name-and-ids, which the backend no longer serves —
 * it 404s, the catch swallowed it, and the build produced zero course pages, so
 * every course URL paid for an on-demand render on its first visit. The paged
 * /courses listing is the supported replacement.
 *
 * Location variants (/{category}/{course}/{location}) are left to on-demand ISR
 * on purpose: there is one per course per location, which is far too many to
 * prerender, and they are reachable because dynamicParams stays on.
 */
export async function generateStaticParams() {
    const PAGE_SIZE = 50;

    async function fetchPage(page: number) {
        const queryParams = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
        const res = await fetchFromBackend('/courses', { queryParams });
        if (!res.ok) {
            console.error(`[generateStaticParams] /courses page ${page} failed: ${res.status}`);
            return null;
        }
        return res.json();
    }

    try {
        const first = await fetchPage(1);
        if (!first) return [];

        const courses: any[] = [...(first.data || [])];

        return courses
            .map((course: any) => ({
                slug: course.category_slug || course.category?.slug,
                course: [course.slug],
            }))
            .filter((params) => Boolean(params.slug && params.course[0]));
    } catch (error) {
        console.error("Error generating static params for courses:", error);
        return [];
    }
}

export const revalidate = false; // Pure On-Demand ISR: cached permanently on Edge CDN until webhook purge

const getCourse = cache(async (slug: string, location?: string, pageUrl?: string) => {
    if (slug?.includes('.') || (location && location.includes('.'))) {
        return null;
    }
    try {
        const apiPath = location ? `/courses/${slug}/${location}` : `/courses/${slug}`;
        const response = await fetchFromBackend(apiPath, {
            next: { tags: [`course-${slug}`, 'courses'] }
        });

        // Only a 404/410 means the course is genuinely gone. Any other failure
        // is the backend being unavailable, and returning null for those made
        // the page call notFound() — which, with `revalidate = false`, cached a
        // permanent 404 for a course that exists. Throwing keeps the miss out
        // of the ISR cache.
        if (response.status === 404 || response.status === 410) {
            return null;
        }

        if (!response.ok) {
            throw new Error(`[course] ${apiPath} responded ${response.status}`);
        }

        const cacheStatus = response.headers.get('x-cache');
        if (cacheStatus && cacheStatus.toUpperCase().includes('MISS') && pageUrl) {
            import("@/lib/cloudflare").then(({ purgeCloudflareCache }) => {
                purgeCloudflareCache([pageUrl]).catch(err => {
                    console.error("[Cloudflare Purge Error] in getCourse:", err);
                });
            }).catch(err => {
                console.error("[Import Error] cloudflare:", err);
            });
        }

        return await response.json();
    } catch (error) {
        console.error("Error fetching course:", error);
        // Network failures and the 15s fetch timeout land here. Same reasoning
        // as above: never turn an outage into a cached 404.
        throw error;
    }
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string, course: string[] }> }): Promise<Metadata> {
    const { slug, course: courseParts } = await params;

    if (isStaticAsset(slug) || courseParts.some(isStaticAsset)) {
        return {};
    }

    const courseSlug = courseParts[0];
    const locationSlug = courseParts[1];

    const baseUrl = env.NEXT_PUBLIC_SITE_URL || 'https://skilldeck.net';
    const pageUrl = `${baseUrl.replace(/\/$/, '')}/${slug}/${courseParts.join('/')}`;

    const course = await getCourse(courseSlug, locationSlug, pageUrl);

    if (!course) {
        return {
            title: "Course Not Found",
        };
    }

    const canonical = buildCanonical({
        stored: course.canonicalUrl,
        fallbackPath: `/${slug}/${courseSlug}`,
        extraSegment: locationSlug,
    });

    return {
        title: course.metaTitle || course.course_title,
        description: course.metaDescription,
        keywords: course.keywords,
        robots: course.metaRobots || {
            index: true,
            follow: true,
        },
        alternates: {
            canonical,
        },
        openGraph: {
            title: course.ogTitle || course.metaTitle,
            description: course.ogDescription || course.metaDescription,
        },
    };
}

export default async function CoursePage({
    params,
}: {
    params: Promise<{ slug: string, course: string[] }>;
}) {
    const { slug: categorySlug, course: courseParts } = await params;

    if (isStaticAsset(categorySlug) || courseParts.some(isStaticAsset)) {
        notFound();
    }

    const courseSlug = courseParts[0];
    const locationSlug = courseParts[1];

    const siteUrl = env.NEXT_PUBLIC_SITE_URL || 'https://skilldeck.net';
    const pageUrl = `${siteUrl.replace(/\/$/, '')}/${categorySlug}/${courseParts.join('/')}`;

    const course = await getCourse(courseSlug, locationSlug, pageUrl);

    if (!course) {
        return await redirectOrNotFound(`/${categorySlug}/${courseParts.join('/')}`);
    }

    if (course.category?.slug && course.category.slug !== categorySlug) {
        return await redirectOrNotFound(`/${categorySlug}/${courseParts.join('/')}`);
    }

    const courseSchema = {
        "@context": "https://schema.org",
        "@type": "Course",
        "name": course.course_title,
        "description": course.metaDescription || course.course_title,
        "provider": {
            "@type": "Organization",
            "name": "SkillDeck",
            "sameAs": "https://www.skilldeck.net"
        }
    };

    // Only real ratings from the backend. The old 4.5 / 2700 fallback stamped the
    // same invented rating on every course and city page — fabricated review
    // markup, which Google treats as spammy structured data. A Product with no
    // rating, offer or review is invalid on its own, so it is skipped entirely.
    const ratingValue = Number(course.aggregateRating?.ratingValue);
    const reviewCount = Number(course.aggregateRating?.reviewCount);
    const productSchema = ratingValue > 0 && reviewCount > 0
        ? {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": course.course_title,
            "description": course.metaDescription || course.course_title,
            "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": ratingValue,
                "reviewCount": reviewCount
            }
        }
        : null;

    let faqSchema = null;
    if (course.faqs && course.faqs.length > 0) {
        faqSchema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "name": `FAQ for ${course.course_title}`,
            "mainEntity": course.faqs.map((faq: any) => ({
                "@type": "Question",
                "name": faq.title,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": faq.value?.replace(/<[^>]*>?/gm, '')
                }
            }))
        } as any;
    }

    const itemListElement = [
        {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": env.NEXT_PUBLIC_SITE_URL
        },
        {
            "@type": "ListItem",
            "position": 2,
            "name": course.category?.name || "Courses",
            "item": `${env.NEXT_PUBLIC_SITE_URL}/${course.category?.slug || ""}`
        }
    ];

    if (locationSlug) {
        itemListElement.push({
            "@type": "ListItem",
            "position": 3,
            "name": course.course_name || course.course_title,
            "item": `${env.NEXT_PUBLIC_SITE_URL}/${categorySlug}/${courseSlug}`
        });
        itemListElement.push({
            "@type": "ListItem",
            "position": 4,
            "name": formatLocation(locationSlug),
            "item": `${env.NEXT_PUBLIC_SITE_URL}/${categorySlug}/${courseParts.join('/')}`
        });
    } else {
        itemListElement.push({
            "@type": "ListItem",
            "position": 3,
            "name": course.course_title,
            "item": `${env.NEXT_PUBLIC_SITE_URL}/${categorySlug}/${courseSlug}`
        });
    }

    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": itemListElement
    };

    return (
        <SchedulesProvider slug={courseSlug}>
            <div className="flex flex-col min-h-screen">
                {/* Emitted on the location URLs too, not just the canonical course
                    page. Each city URL carries its own self-referencing canonical
                    and stands alone in the index, so withholding Course, Product
                    and FAQ here cost those pages their rich results — the Product
                    node is what carries the rating that renders review stars.
                    Repeating a description across genuinely distinct location
                    pages is not a duplicate-content signal. */}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
                />
                {productSchema && (
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
                    />
                )}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
                />
                {faqSchema && (
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                    />
                )}
                <MainNav />
                <main className="flex-1 bg-white">
                    <CourseHero
                        course={course}
                        courseSlug={courseSlug}
                        locationSlug={locationSlug}
                    />
                    <div className="container mx-auto px-4 lg:px-0 md:py-12">
                        <TopPartnersSection courseSlug={courseSlug} courseTitle={course?.course_name || course?.title} locationSlug={locationSlug} />
                    </div>
                    {locationSlug ? (
                        <CourseOverviewGated
                            courseSlug={courseSlug}
                            courseTitle={course.course_title}
                        />
                    ) : (
                        <CourseOverview
                            data={course}
                            courseSlug={courseSlug}
                            courseName={course.course_name}
                        />
                    )}
                    <div className="container mx-auto px-4 lg:px-0 pb-16 space-y-12">
                        {/* INTERNAL-LINKS-DISABLED: always rendered while the empty related-links block stands in. Was:
                            (course.bottomSection?.value || course.internalSection?.value) && ( */}
                        {(
                            <div className="space-y-6">
                                {course.bottomSection?.value && (
                                    <CourseAccordionSection
                                        title={course.bottomSection.title}
                                        value={course.bottomSection.value}
                                    />
                                )}
                                {/* INTERNAL-LINKS-DISABLED: internal links hidden for now. See docs/internal-links-disabled.md
                                {course.internalSection?.value && (
                                    <CourseRelatedLinks
                                        title={course.internalSection.title}
                                        value={course.internalSection.value}
                                    />
                                )}
                                */}
                                <RelatedLinksPlaceholder title={course.internalSection?.title} />
                            </div>
                        )}
                    </div>
                </main>
                <Footer />
            </div>
        </SchedulesProvider>
    );
}
