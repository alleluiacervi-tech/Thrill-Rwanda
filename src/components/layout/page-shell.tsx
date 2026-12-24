import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { Analytics } from "@/components/layout/analytics";
import { PageBar } from "@/components/layout/page-bar";
import { PageOfferProvider } from "@/components/layout/page-offer-context";
import { headerMenus } from "@/lib/menus";
import { breadcrumbJsonLd, JsonLd } from "@/components/seo/json-ld";
import { HeroVideo } from "@/components/layout/hero-video";
import { Container } from "@/components/ui/primitives";
import type { PageOffer } from "@/lib/page-offer";
import { getSite } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Admin → Settings: a message across the top of every public page, e.g. holiday hours or an offer. */
export async function AnnouncementBar() {
  const { announcement } = await getSite();
  if (!announcement) return null;
  return (
    <div role="status" className="relative z-50 bg-sun-500 px-4 py-2 text-center text-2xs font-semibold text-forest-950 sm:text-sm">
      {announcement}
    </div>
  );
}

/** Header + footer wrapper so interior pages don't repeat the chrome. */
export function PageShell({
  children,
  overHero = false,
  offer,
}: {
  children: React.ReactNode;
  overHero?: boolean;
  /** What this page sells, where the page knows more than its address (src/lib/page-offer.ts). */
  offer?: Partial<PageOffer>;
}) {
  return (
    <PageOfferProvider value={offer}>
      <AnnouncementBar />
      <SiteHeader overHero={overHero} menus={headerMenus} />
      <main id="main">{children}</main>
      <SiteFooter />
      <PageBar />
      <WhatsAppButton />
      <Analytics />
    </PageOfferProvider>
  );
}

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({
  items,
  className,
}: {
  items: Crumb[];
  className?: string;
}) {
  // The visible trail is also the BreadcrumbList, so the markup never claims a path the page does not show.
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <JsonLd data={breadcrumbJsonLd(items)} />
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <li>
          <Link href="/" className="relative after:absolute after:-inset-x-1 after:-inset-y-3 opacity-90 transition-opacity hover:opacity-100">
            Home
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <ChevronRight className="size-3 opacity-40" aria-hidden />
            {item.href && i < items.length - 1 ? (
              <Link
                href={item.href}
                className="relative after:absolute after:-inset-x-1 after:-inset-y-3 opacity-90 transition-opacity hover:opacity-100"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * The top of an interior page.
 *
 * With a photograph, the picture leads and the words sit at its foot: the
 * name on the left, one sentence on the right. Without one, the page opens
 * quietly on paper, for pages people come to for an answer.
 */
export function PageHero({
  title,
  lede,
  crumbs,
  image,
  imagePosition = "center",
  video,
  size = "tall",
  children,
  className,
}: {
  title: React.ReactNode;
  lede?: React.ReactNode;
  crumbs?: Crumb[];
  image?: string;
  imagePosition?: string;
  /** A silent looping film over the photograph (which is then its still): 720p and 1080p files. */
  video?: { sd: string; hd: string };
  /** "short" where a list the visitor came for follows directly. */
  size?: "tall" | "short";
  children?: React.ReactNode;
  className?: string;
}) {
  const words = (
    <div className="grid gap-x-20 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end">
      <h1 className={`max-w-4xl text-display ${image ? "on-media text-white" : ""}`}>{title}</h1>
      {lede ? (
        <p className={cn("max-w-xl text-[1.0625rem] leading-relaxed", image ? "on-media text-white/90" : "text-[var(--ink-muted)]")}>
          {lede}
        </p>
      ) : null}
    </div>
  );

  if (!image) {
    return (
      <section className={cn("border-b border-[var(--line)]", className)}>
        <Container wide className="pb-12 pt-8 sm:pb-16 sm:pt-12">
          {crumbs ? <Breadcrumbs items={crumbs} className="mb-10" /> : null}
          {words}
          {children}
        </Container>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "on-dark relative isolate -mt-[4.5rem] flex flex-col justify-end overflow-hidden bg-forest-950 pb-10 pt-32 sm:pb-14 lg:-mt-24 lg:pt-44",
        size === "tall" ? "min-h-[36rem] lg:min-h-[min(88svh,52rem)]" : "min-h-[24rem] lg:min-h-[28rem]",
        className,
      )}
    >
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover" style={{ objectPosition: imagePosition }} />
      {video ? <HeroVideo sd={video.sd} hd={video.hd} position={imagePosition} /> : null}
      {/* Neutral, and only where words sit: the photograph keeps its colour. */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-0 -z-10 bg-linear-to-t from-[rgb(8_20_15/0.88)]",
          size === "tall" ? "h-4/5 via-[rgb(8_20_15/0.42)] to-transparent" : "h-full via-[rgb(8_20_15/0.58)] to-[rgb(8_20_15/0.2)]",
        )}
      />
      <div aria-hidden className="scrim-t absolute inset-x-0 top-0 -z-10 h-40" />
      <Container wide className="relative">
        {crumbs ? <Breadcrumbs items={crumbs} className="on-media mb-6 text-white/90" /> : null}
        {words}
        {children}
      </Container>
    </section>
  );
}

/**
 * A page whose job is a form: the photograph and what it is for stay on the
 * left while the form is filled in on the right. On phones the photograph is
 * a short band above it.
 */
export function FormPage({
  title,
  lede,
  crumbs,
  image,
  imagePosition = "center",
  children,
}: {
  title: string;
  lede: React.ReactNode;
  crumbs: Crumb[];
  image: string;
  imagePosition?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-[var(--line)] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="on-dark relative isolate flex min-h-[21rem] flex-col justify-end overflow-hidden bg-forest-950 px-5 pb-8 pt-16 text-white sm:px-8 lg:sticky lg:top-0 lg:h-svh lg:px-12 lg:pb-14 lg:pt-28">
        <Image src={image} alt="" fill priority sizes="(min-width: 1024px) 42vw, 100vw" className="-z-10 object-cover" style={{ objectPosition: imagePosition }} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[rgb(8_20_15/0.92)] via-[rgb(8_20_15/0.68)] to-[rgb(8_20_15/0.35)] lg:via-[rgb(8_20_15/0.45)] lg:to-transparent" />
        <Breadcrumbs items={crumbs} className="on-media mb-5 text-white/90" />
        <h1 className="on-media max-w-[14ch] font-display text-[clamp(2.5rem,1.6rem+2.8vw,4.25rem)] font-light leading-[0.98] tracking-[-0.015em] text-white">
          {title}
        </h1>
        <div className="on-media mt-5 max-w-md text-[1.0625rem] leading-relaxed text-white/90">{lede}</div>
      </div>
      <div className="px-5 py-12 sm:px-8 lg:px-16 lg:py-20">
        <div className="mx-auto max-w-2xl">{children}</div>
      </div>
    </div>
  );
}
