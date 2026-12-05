import { Metadata } from "next";
import { cache } from "react";
import { redirectOrNotFound } from "@/lib/redirects";
import { fetchFromBackend } from "@/lib/apiProxy";
import { env } from "@/lib/env";
import MainNav from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
// INTERNAL-LINKS-DISABLED: restore with the internal links. See docs/internal-links-disabled.md
// import CourseRelatedLinks from "@/components/category/courses/overview/CourseRelatedLinks";
import CourseAccordionSection from "@/components/category/courses/overview/CourseAccordionSection";
import { fetchPlans } from "@/lib/plans";
import { getAllServices, getServicesCategories } from "@/lib/services";
import { getPatternsForService } from "@/lib/patterns";

// Import modular components
import { ServiceData } from "@/components/services/types";
import ServiceHero from "@/components/services/ServiceHero";
import ServiceWhyChooseUs from "@/components/services/ServiceWhyChooseUs";
import ServiceBenefits from "@/components/services/ServiceBenefits";
import ServiceApproach from "@/components/services/ServiceApproach";
import ServiceAddons from "@/components/services/ServiceAddons";
import ServiceStrategyComponent from "@/components/services/ServiceStrategy";
import ServiceWhyOpt from "@/components/services/ServiceWhyOpt";
import ServiceBusiness from "@/components/services/ServiceBusiness";
import ServiceFaq from "@/components/services/ServiceFaq";
import { ServiceIdentityProvider } from "@/components/services/ServiceIdentityContext";
import ServicesGrid from "@/components/Home/elements/ServicesGrid";
import CourseSectionsNav, { SectionLink } from "@/components/category/courses/overview/CourseSectionsNav";
import PricingSection from "@/components/Pricing/PricingSection";
import ServicePatternLinks from "@/components/services/ServicePatternLinks";
import RelatedLinksPlaceholder from "@/components/category/courses/overview/RelatedLinksPlaceholder";

export const revalidate = false; // Pure On-Demand ISR: cached permanently on Edge CDN until webhook purge

export async function generateStaticParams() {
    try {
        const categories = await getServicesCategories();
        const slugs = new Set<string>();
        categories.forEach(cat => {
            (cat.services || []).forEach(svc => {
                if (svc.slug) slugs.add(svc.slug);
            });
        });
        return Array.from(slugs).map(slug => ({ slug }));
    } catch (error) {
        console.error("Error generating static params for services:", error);
        return [];
    }
}

interface ServiceParams {
    slug: string;
}

// Function to fetch service data
const getServiceData = cache(async (slug: string, pageUrl?: string): Promise<ServiceData | null> => {
    try {
        const response = await fetchFromBackend(`/services/${slug}`, {
            next: { tags: [`service-${slug}`, 'services'] }
        });

        // Only a 404/410 means the service is genuinely gone; every other
        // failure is an outage. Returning null for those cached a permanent
        // 404 for a live page, because `revalidate = false` never retries.
        if (response.status === 404 || response.status === 410) {
            return null;
        }

        if (!response.ok) {
            throw new Error(`[service] /services/${slug} responded ${response.status}`);
        }

        const cacheStatus = response.headers.get('x-cache');
        if (cacheStatus && cacheStatus.toUpperCase().includes('MISS') && pageUrl) {
            import("@/lib/cloudflare").then(({ purgeCloudflareCache }) => {
                purgeCloudflareCache([pageUrl]).catch(err => {
                    console.error("[Cloudflare Purge Error] in getServiceData:", err);
                });
            }).catch(err => {
                console.error("[Import Error] cloudflare:", err);
            });
        }

        const json = await response.json();
        return json.data || json;
    } catch (error) {
        console.error("Error fetching service:", error);
        // Network failures and the 15s fetch timeout land here.
        throw error;
    }
});

// Metadata Generator
export async function generateMetadata({ params }: { params: Promise<ServiceParams> }): Promise<Metadata> {
    const { slug } = await params;
    const baseUrl = env.NEXT_PUBLIC_SITE_URL || 'https://skilldeck.net';
    const pageUrl = `${baseUrl.replace(/\/$/, '')}/services/${slug}`;

    const service = await getServiceData(slug, pageUrl);

    if (!service) {
        return {
            title: "Service Not Found",
        };
    }

    const ogImage = service.ogImage || service.banner?.media?.url || service.servicecard?.thumbnail;

    return {
        title: service.metaTitle || `${service.name} | SkillDeck`,
        description: service.metaDescription,
        keywords: service.keywords,
        robots: service.metaRobots || {
            index: true,
            follow: true,
        },
        alternates: {
            canonical: pageUrl,
        },
        openGraph: {
            title: service.ogTitle || service.metaTitle || service.name,
            description: service.ogDescription || service.metaDescription,
            url: pageUrl,
            type: "website",
            ...(ogImage ? { images: [{ url: ogImage, alt: service.banner?.media?.alt || service.name }] } : {}),
        },
        ...(ogImage
            ? {
                twitter: {
                    card: "summary_large_image" as const,
                    title: service.ogTitle || service.metaTitle || service.name,
                    description: service.ogDescription || service.metaDescription,
                    images: [ogImage],
                },
            }
            : {}),
    };
}

// Service Page Component
export default async function ServicePage({ params }: { params: Promise<ServiceParams> }) {
    const { slug } = await params;
    const siteUrl = env.NEXT_PUBLIC_SITE_URL || 'https://skilldeck.net';
    const pageUrl = `${siteUrl.replace(/\/$/, '')}/services/${slug}`;

    const [service, plans, allServices, servicePatterns] = await Promise.all([
        getServiceData(slug, pageUrl),
        fetchPlans("USD"),
        // Cross-sell list. A failure here must not take the page down, so it
        // degrades to an empty catalogue and the band simply does not render.
        getAllServices().catch(() => []),
        // The /info/<slug> pages built from this service. Same rule: a failure
        // drops the band rather than the page.
        getPatternsForService(slug).catch(() => [])
    ]);

    if (!service) {
        return await redirectOrNotFound(`/services/${slug}`);
    }

    // JSON-LD Schemas
    const serviceSchema = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": service.name,
        "description": service.metaDescription || service.name,
        "provider": {
            "@type": "Organization",
            "name": "SkillDeck",
            "sameAs": "https://www.skilldeck.net"
        }
    };

    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": siteUrl
            },
            {
                "@type": "ListItem",
                "position": 2,
                "name": "Services",
                "item": `${siteUrl}/services`
            },
            {
                "@type": "ListItem",
                "position": 3,
                "name": service.name,
                "item": pageUrl
            }
        ]
    };

    let serviceFaqSchema: any = null;
    if (service.faqs?.accordions && service.faqs.accordions.length > 0) {
        serviceFaqSchema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "name": `FAQ for ${service.name}`,
            "mainEntity": service.faqs.accordions.map((faq: any) => ({
                "@type": "Question",
                "name": faq.title,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": faq.description?.replace(/<[^>]*>?/gm, '')
                }
            }))
        };
    }

    // Section presence — drives the floating sections nav
    const hasWhy = Boolean(service.whyservice?.title) || (service.whyservice?.points || []).length > 0;
    const hasBenefits = (service.benefits?.points || []).length > 0;
    const hasApproach =
        (service.approach?.steps || []).length > 0 ||
        (service.approach?.kpis?.kpiCategory || []).length > 0 ||
        (service.approach?.tools?.content || []).length > 0;
    const hasStrategy = (service.strategy?.points || []).length > 0 || (service.strategy?.stats || []).length > 0;
    const hasWhyOpt = (service.whyopt?.points || []).length > 0 || (service.whyopt?.stats || []).length > 0;
    const hasBusiness = (service.business?.points || []).length > 0;
    const hasAddons =
        (service.addons?.cards || []).length > 0 ||
        (service.addons?.content?.points || []).length > 0 ||
        (service.addons?.highlight?.points || []).length > 0;
    const hasFaq = (service.faqs?.accordions || []).some((f) => f?.title);
    const otherServices = allServices.filter((s) => s.slug && s.slug !== slug);

    const chapters: SectionLink[] = [
        ...(hasWhy ? [{ id: "why", label: "The Reality" }] : []),
        ...(hasBenefits ? [{ id: "benefits", label: "The Outcome" }] : []),
        ...(hasApproach ? [{ id: "approach", label: "How We Work" }] : []),
        { id: "plans", label: "Plans" },
        ...(hasStrategy ? [{ id: "strategy", label: "Strategy" }] : []),
        ...(hasWhyOpt ? [{ id: "credentials", label: "Why SkillDeck" }] : []),
        ...(hasBusiness ? [{ id: "expertise", label: "Our Expertise" }] : []),
        ...(hasAddons ? [{ id: "addons", label: "Add-Ons" }] : []),
        ...(otherServices.length > 0 ? [{ id: "other-services", label: "Other Services" }] : []),
        ...(servicePatterns.length > 0 ? [{ id: "guides", label: "Related Guides" }] : []),
        ...(hasFaq ? [{ id: "faq", label: "FAQ" }] : []),
    ];

    return (
        <div className="flex flex-col min-h-screen bg-white">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            {serviceFaqSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceFaqSchema) }}
                />
            )}
            <MainNav />

            {/* Names the service for every CTA nested in the sections below, so a lead
                carries the service instead of it being guessed from the URL. */}
            <ServiceIdentityProvider name={service.name} slug={slug}>
                <main className="flex-1">
                {/* Hero Section */}
                <ServiceHero
                    banner={service.banner}
                    servicestats={service.servicestats}
                    serviceName={service.name}
                    servicecard={service.servicecard}
                    serviceCategory={service.serviceCategory}
                    fallbackTagline={service.servicecard?.tagline}
                    description={service.description}
                    highlights={service.whyservice?.points}
                    brochureUrl={service.leadmagnet?.[0]?.broucher?.url}
                    clientsCount={service.servicecard?.clients}
                />

                {/* Floating sections nav — same one the course pages use. It shows
                    while #service-sections is on screen. */}
                <CourseSectionsNav sections={chapters} regionId="service-sections" />

                <div id="service-sections">
                {/* 01 — Why Choose Us */}
                <ServiceWhyChooseUs
                    whyservice={service.whyservice}
                    serviceName={service.name}
                />

                {/* 02 — Benefits */}
                <ServiceBenefits benefits={service.benefits} />

                {/* 03 — Our Approach / Framework */}
                <ServiceApproach
                    approach={service.approach}
                    strategy={service.strategy}
                    media={service.strategy?.video || service.strategy?.media}
                />

                {/* Pricing Plans Section */}
                <PricingSection plans={plans} />

                {/* 04 — Strategy Section */}
                <ServiceStrategyComponent strategy={service.strategy} />

                {/* 05 — Why Opt / Core Value Proposition */}
                <ServiceWhyOpt whyopt={service.whyopt} />

                {/* 06 — Business / Our Expertise Section */}
                <ServiceBusiness business={service.business} />

                {/* 07 — Highlight & Addons Section */}
                <ServiceAddons addons={service.addons} />

                {/* 09 — Other Services Grid */}
                <ServicesGrid
                    services={otherServices.length > 0 ? otherServices : allServices}
                    id="other-services"
                />

                {/* 10 — Related /info/ guides built from this service */}
                <ServicePatternLinks patterns={servicePatterns} serviceName={service.name} />

                {/* 08 — FAQ Accordion Section */}
                <ServiceFaq faqs={service.faqs} serviceName={service.name} />
                </div>

                {/* Bottom and Internal Sections */}
                {/* INTERNAL-LINKS-DISABLED: always rendered while the empty related-links block stands in. Was:
                    (service.bottomSection?.value || service.internalSection?.value) && ( */}
                {(
                    <div className="container mx-auto px-4 lg:px-0 pb-12 md:pb-16 2xl:pb-20 space-y-6">
                        {service.bottomSection?.value && (
                            <CourseAccordionSection
                                title={service.bottomSection.title || ""}
                                value={service.bottomSection.value || ""}
                            />
                        )}
                        {/* INTERNAL-LINKS-DISABLED: internal links hidden for now. See docs/internal-links-disabled.md
                        {service.internalSection?.value && (
                            <CourseRelatedLinks
                                title={service.internalSection.title || ""}
                                value={service.internalSection.value || ""}
                            />
                        )}
                        */}
                        <RelatedLinksPlaceholder title={service.internalSection?.title} />
                    </div>
                )}
                </main>
            </ServiceIdentityProvider>

            {/* <ServiceMobileCta serviceName={service.name} /> */}

            <Footer />
        </div>
    );
}
