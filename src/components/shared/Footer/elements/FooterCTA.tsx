"use client";

import { useLeadModal } from "@/components/Forms/LeadModalContext";
import { ArrowRight, Cloud, HeadphonesIcon, Sparkles, Zap } from "lucide-react";
import Link from "next/link";

/** What every plan includes, as small glass badges under the copy. */
const perks = [
    { label: "No setup fees", icon: Zap },
    { label: "Free migration", icon: Cloud },
    { label: "24/7 support", icon: HeadphonesIcon },
];

const FooterCTA = () => {
    const { openModal } = useLeadModal();

    return (
        <div className="relative z-10 pt-16 md:pt-24">
            <div className="container mx-auto px-4 sm:px-2 xl:px-0">
                {/* Open layout on the white page: no card, no border */}
                <div>
                    <div className="relative">

                        <div className="relative grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
                            <div>
                                <span className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-semibold text-brand-primary">
                                    <Sparkles className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                                    Ready to transform your business?
                                </span>
                                <h2 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight text-brand-dark md:text-6xl">
                                    Stay ahead.
                                    <br />
                                    <span className="text-brand-gradient">Stay focused.</span>
                                </h2>
                                <p className="mt-5 max-w-xl text-base leading-7 text-brand-muted md:text-lg">
                                    Skilldeck is built for trainers and training institutes who want to focus on what matters:
                                    delivering great training and growing their business.
                                </p>
                                <ul className="mt-7 flex flex-wrap gap-2.5">
                                    {perks.map(({ label, icon: Icon }) => (
                                        <li
                                            key={label}
                                            className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-medium text-brand-dark"
                                        >
                                            <Icon className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                                            {label}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="flex flex-col gap-3 lg:items-end">
                                <a
                                    href="https://console.skilldeck.net/signup"
                                    rel="nofollow"
                                    target="_blank"
                                    className="group relative inline-flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-brand-gradient px-8 text-base font-semibold text-white shadow-[0_10px_30px_-8px_rgba(92,63,250,0.55)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto"
                                >
                                    {/* Sheen that sweeps across on hover */}
                                    <span aria-hidden="true" className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100 motion-reduce:hidden" />
                                    Start free trial
                                    <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                                </a>
                                <button
                                    type="button"
                                    onClick={() => openModal({
                                        formTitle: "Talk to our Sales Team",
                                        formDescription: "Tell us about your training business goals and we will customize a plan for you.",
                                        source: "enquiry",
                                        formId: 1
                                    })}
                                    className="inline-flex h-14 w-full cursor-pointer items-center justify-center rounded-2xl bg-slate-100 px-8 text-base font-semibold text-brand-dark transition-colors duration-200 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto"
                                >
                                    Talk to sales
                                </button>
                                <p className="text-sm text-brand-muted lg:text-right">Trusted by 500+ training institutes worldwide.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FooterCTA;
