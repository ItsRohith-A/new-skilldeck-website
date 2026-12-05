"use client";

import { ArrowUp } from "lucide-react";

export default function ScrollToTop() {
    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <button
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="w-10 h-10 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-slate-300 hover:bg-brand-primary hover:border-brand-primary hover:text-white transition-colors cursor-pointer"
        >
            <ArrowUp className="w-4 h-4" />
        </button>
    );
}
