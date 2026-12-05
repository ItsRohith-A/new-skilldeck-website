import { ArrowUpRight, GraduationCap, LayoutGrid, Mail, Phone, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import FooterCTA from "./FooterCTA";
import FooterLinks from "./FooterLinks";
import FooterStretchMark from "./FooterStretchMark";
import ScrollToTop from "./ScrollToTop";
import SocialLinks from "./SocialLinks";
import type { FooterData } from "@/types/footer";
import type { ServiceRef } from "@/lib/services";

const SUPPORT_EMAIL = "hello@skilldeck.net";
/**
 * Wordmark for the dark footer: public/logos/mainlogo.svg with its dark text fill set to white.
 * The CMS logo is a PNG on a white background, which would show as a white block here.
 */
const LIGHT_LOGO = "/logos/mainlogo-light.svg";

interface FooterViewProps {
    data: FooterData;
    /** popular_services resolved to names and slugs */
    services: ServiceRef[];
}

type DirectoryLink = { label: string; href: string };

/** A directory group (top categories, services, courses) as a glass bento card of pill links. */
function DirectoryCard({ title, icon: Icon, links }: { title: string; icon: LucideIcon; links: DirectoryLink[] }) {
    if (!links.length) return null;
    return (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-7">
            <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-lg shadow-brand-primary/30">
                    <Icon className="h-4 w-4 text-white" aria-hidden="true" />
                </span>
                <h3 className="text-base font-semibold text-white">{title}</h3>
            </div>
            <ul className="flex flex-wrap gap-2">
                {links.map((link) => (
                    <li key={link.href}>
                        <Link
                            href={link.href}
                            className="group inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-3.5 pr-2.5 text-[13px] text-slate-300 transition-colors duration-200 hover:border-violet-400/50 hover:bg-brand-primary/20 hover:text-white focus-visible:outline-2 focus-visible:outline-brand-primary"
                        >
                            {link.label}
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-colors duration-200 group-hover:text-white" aria-hidden="true" />
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function FooterView({ data, services }: FooterViewProps) {
    // The brand / About Us column: order 1, or the one titled "About"
    const brandColumn = data.footer_columns?.find(
        (col) => col.order === 1 || col.title?.toLowerCase().includes("about")
    );
    const brandContent = brandColumn?.content;
    const phones = (data.numbers || []).filter(Boolean);

    const categoryLinks = (data.popular_categories || []).map((cat) => ({ label: cat.name, href: `/${cat.slug}` }));
    const serviceLinks = services.map((service) => ({ label: service.name, href: `/services/${service.slug}` }));
    const courseLinks = (data.popular_courses || []).map((course) => ({
        label: course.name,
        href: course.categorySlug ? `/${course.categorySlug}/${course.slug}` : `/${course.slug}`,
    }));
    const hasDirectory = categoryLinks.length + serviceLinks.length + courseLinks.length > 0;

    // The CMS ribbon carries a fixed year ("© 2026 Skilldeck…"); keep it current
    const year = new Date().getFullYear();
    const ribbon = data.bottom_ribbon?.replace(/\b(19|20)\d{2}\b/, String(year)) || `© ${year} Skilldeck. All rights reserved.`;

    const contactClass =
        "group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 pr-4 transition-colors duration-200 hover:border-white/20 hover:bg-white/[0.06]";

    return (
        <>
        {/* CTA sits on the page's white background, above the dark footer */}
        <section className="bg-white pb-16 md:pb-24">
            <FooterCTA />
        </section>

        <footer className="relative overflow-hidden bg-[#070b1a] text-slate-400" id="footer" aria-labelledby="footer-heading">
            <h2 id="footer-heading" className="sr-only">Footer</h2>

            {/* Gradient hairline along the top edge, and a soft glow at the top */}
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,#7c5cff,#fe6a1b,transparent)]" />
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-primary/20 blur-[140px]" />

            <div className="container relative mx-auto px-4 sm:px-2 xl:px-0">
                {/* Brand and link columns */}
                <div className="grid grid-cols-1 gap-12 pb-14 pt-16 md:pt-20 lg:grid-cols-12 lg:gap-8">
                    <div className="lg:col-span-4 lg:pr-6">
                        <Link href="/" aria-label="Skilldeck home" className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary">
                            <Image src={LIGHT_LOGO} alt="Skilldeck" width={160} height={34} className="h-9 w-auto" />
                        </Link>

                        {brandContent && (
                            <p className="mt-5 max-w-sm text-[15px] leading-7 text-slate-400">{brandContent}</p>
                        )}

                        <div className="mt-7 flex flex-col gap-2.5 sm:max-w-sm">
                            <Link href={`mailto:${SUPPORT_EMAIL}`} rel="nofollow" className={contactClass}>
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/20 text-violet-300">
                                    <Mail className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-xs text-slate-500">Email us</span>
                                    <span className="block truncate text-sm font-medium text-slate-100">{SUPPORT_EMAIL}</span>
                                </span>
                                <ArrowUpRight className="ml-auto h-4 w-4 text-slate-600 transition-colors duration-200 group-hover:text-white" aria-hidden="true" />
                            </Link>
                            {phones.map((phone) => (
                                <Link key={phone} href={`tel:${phone.replace(/[^0-9+]/g, "")}`} rel="nofollow" className={contactClass}>
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-secondary/15 text-orange-300">
                                        <Phone className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-xs text-slate-500">Call us</span>
                                        <span className="block text-sm font-medium text-slate-100">{phone}</span>
                                    </span>
                                    <ArrowUpRight className="ml-auto h-4 w-4 text-slate-600 transition-colors duration-200 group-hover:text-white" aria-hidden="true" />
                                </Link>
                            ))}
                        </div>
                    </div>

                    <FooterLinks columns={data.footer_columns} />
                </div>

                {/* Directory: top categories, services and courses as bento cards */}
                {hasDirectory && (
                    <div className="grid grid-cols-1 gap-4 pb-14 md:grid-cols-2">
                        <DirectoryCard title="Top Categories" icon={GraduationCap} links={categoryLinks} />
                        <DirectoryCard title="Top Services" icon={LayoutGrid} links={serviceLinks} />
                        <DirectoryCard title="Top Courses" icon={GraduationCap} links={courseLinks} />
                    </div>
                )}

                {data.disclaimer && (
                    <p className="pb-8 text-xs leading-5 text-slate-500">{data.disclaimer}</p>
                )}

                {/* Bottom bar */}
                <div className="flex flex-col-reverse items-start gap-5 border-t border-white/10 py-8 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500">{ribbon}</p>
                    <div className="flex items-center gap-3">
                        <SocialLinks items={data.social} />
                        <ScrollToTop />
                    </div>
                </div>
            </div>

            {/* Oversized wordmark, revealed only by over-scrolling past the bottom */}
            <FooterStretchMark />
        </footer>
        </>
    );
}
