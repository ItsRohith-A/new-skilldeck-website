"use client";

import SectionTag from "@/components/ui/SectionTag";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

/**
 * INTERNAL-LINKS-DISABLED: an empty related-links accordion standing in for the internal links
 * while they are switched off. Same look as CourseRelatedLinks, with no links inside. Remove it
 * where you restore the real section (docs/internal-links-disabled.md).
 */
export default function RelatedLinksPlaceholder({ title }: { title?: string }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="border border-gray-200 rounded-3xl bg-white overflow-hidden shadow-sm transition-all duration-300">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                className="w-full text-left px-5 md:px-6 py-5 flex items-center justify-between gap-4 cursor-pointer group"
            >
                <SectionTag text={title || "RELATED LINKS"} />
                <div className={`w-7 h-7 rounded-full bg-purple-50 flex items-center justify-center transition-transform duration-300 ${isOpen ? "rotate-180 bg-purple-100" : ""}`}>
                    <ChevronDown className="w-4 h-4 text-[#7C3AED] shrink-0" />
                </div>
            </button>
            {isOpen && <div className="px-5 md:px-6 pb-5 border-t border-gray-100 pt-4" />}
        </div>
    );
}
