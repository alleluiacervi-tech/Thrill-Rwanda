import Image from "next/image";
import { ImigongoSeam } from "@/components/brand/imigongo";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { Analytics } from "@/components/layout/analytics";
import { breadcrumbJsonLd, JsonLd } from "@/components/seo/json-ld";
import { HeroVideo } from "@/components/layout/hero-video";
import { Container, Eyebrow } from "@/components/ui/primitives";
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
/**
 * The bottom edge of a banner: overlapping ridgelines, drawn from the view
 * north from Kigali toward the Virungas. The page below "rises" out of the
 * banner instead of meeting it at a ruler-straight line, and the back
 * ridge in gold picks up the logo's path.
 */
export function HillsEdge({ className }: { className?: string }) {
  // Since the Dec 2026 redesign the banner closes on a seam of Imigongo peaks, as the homepage film does.
  return <ImigongoSeam className={cn("pointer-events-none absolute inset-x-0 bottom-0", className)} />;
}

export function PageShell({
  children,
  overHero = false,
  welcome = "compact",
}: {
  children: React.ReactNode;
  overHero?: boolean;
  /** The footer's closing band. The homepage has none: it closes on its Imigongo wall. */
  welcome?: "none" | "compact";
}) {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader overHero={overHero} />
      <main id="main">{children}</main>
      <SiteFooter welcome={welcome} />
      <WhatsAppButton />
      <Analytics />
    </>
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
          <Link href="/" className="relative after:absolute after:-inset-x-1 after:-inset-y-3 opacity-65 transition-opacity hover:opacity-100">
            Home
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <ChevronRight className="size-3 opacity-40" aria-hidden />
            {item.href && i < items.length - 1 ? (
              <Link
                href={item.href}
                className="relative after:absolute after:-inset-x-1 after:-inset-y-3 opacity-65 transition-opacity hover:opacity-100"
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

// Compact banner for interior pages. Each page brings its own photograph, so they stop reading as one template.
export function PageHero({
  eyebrow,
  title,
  lede,
  crumbs,
  image,
  imagePosition = "center",
  video,
  edge = true,
  children,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  crumbs?: Crumb[];
  /** Background photograph. Without one the banner falls back to the plain forest ground. */
  image?: string;
  imagePosition?: string;
  /** A silent looping film over the photograph (which is then its still): 720p and 1080p files. */
  video?: { sd: string; hd: string };
  /** The hills-and-sun line along the bottom. Off for a clean cut into the page. */
  edge?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "on-dark relative -mt-[4.5rem] overflow-hidden bg-forest-900 pb-16 pt-[8.5rem] sm:pb-24 lg:-mt-24 lg:pt-48",
        className,
      )}
    >
      {image ? (
        <>
          <Image
            src={image}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: imagePosition }}
          />
          {video ? <HeroVideo sd={video.sd} hd={video.hd} position={imagePosition} /> : null}
          {/* Heavier at the top for the nav and lower left where the type sits; neutral, so the photograph keeps its colour. */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgb(8 20 15 / 0.78) 0%, rgb(8 20 15 / 0.5) 45%, rgb(8 20 15 / 0.12) 100%), linear-gradient(to top, rgb(8 20 15 / 0.6), transparent 55%)",
            }}
          />
          <div aria-hidden className="scrim-t absolute inset-x-0 top-0 h-40" />
        </>
      ) : (
        <>
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 90% at 85% 0%, rgb(47 128 96 / 0.5), transparent 70%), linear-gradient(180deg, var(--color-forest-950), var(--color-forest-900))",
            }}
          />
          <div aria-hidden className="contours-light absolute inset-0 opacity-[0.05]" />
        </>
      )}

      <Container wide className="relative">
        {crumbs ? (
          <Breadcrumbs items={crumbs} className="on-media mb-8 text-white/90" />
        ) : null}
        {eyebrow ? <Eyebrow className="on-media text-sun-300">{eyebrow}</Eyebrow> : null}
        {/* Not cn(): tailwind-merge reads text-display-sm and text-bone-50 as two colours and drops the size. */}
        <h1 className={`on-media max-w-4xl text-display text-white ${eyebrow ? "mt-3" : ""}`}>{title}</h1>
        {lede ? (
          <p className="on-media mt-5 max-w-2xl text-base leading-relaxed text-white/88 sm:text-lg">
            {lede}
          </p>
        ) : null}
        {children}
      </Container>
      {edge ? <HillsEdge /> : null}
    </section>
  );
}
