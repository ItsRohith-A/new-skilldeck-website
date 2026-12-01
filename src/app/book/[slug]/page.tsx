import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight } from "lucide-react";
import MainNav from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BookingFlow, { PublicEventType } from "@/components/Booking/BookingFlow";
import { fetchFromBackend } from "@/lib/apiProxy";

/** "unavailable": the booking API refused or failed; the page says so instead of crashing */
type Loaded = PublicEventType | null | "unavailable";

/** One meeting type's booking page: /book/<link name> */
const loadEventType = cache(async (slug: string): Promise<Loaded> => {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  try {
    const res = await fetchFromBackend(`/booking/event-types/${slug}`, { next: { revalidate: 60 }, skipPurge: true });
    if (res.status === 404) return null;
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`[booking] meeting type "${slug}" failed to load: HTTP ${res.status} ${body.slice(0, 300)}`);
      return "unavailable";
    }
    return ((await res.json()).eventType as PublicEventType) ?? null;
  } catch (err) {
    console.error(`[booking] meeting type "${slug}" failed to load`, err);
    return "unavailable";
  }
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const loaded = await loadEventType((await params).slug);
  const eventType = loaded && loaded !== "unavailable" ? loaded : null;
  return {
    title: eventType ? `Book: ${eventType.name} | SkillDeck` : "Book a meeting | SkillDeck",
    description: eventType?.description?.slice(0, 160) || "Pick a time that works for you.",
    robots: { index: false, follow: true },
  };
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const eventType = await loadEventType((await params).slug);
  if (!eventType) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-b from-white via-blue-50/10 to-white">
      <MainNav />
      <main className="flex-1 px-4 py-20 lg:py-28">
        {eventType === "unavailable" ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-md">
            <p className="text-gray-700">Online booking isn&apos;t available right now. Send us a message and we&apos;ll set up a time with you.</p>
            <Link
              href="/contact-us"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Contact us <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <BookingFlow eventType={eventType} />
        )}
      </main>
      <Footer />
    </div>
  );
}
