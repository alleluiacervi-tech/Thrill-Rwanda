import Image from "next/image";
import { PageHero, type Crumb } from "@/components/layout/page-shell";
import { FlushTiles } from "@/components/journey/flush-tiles";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import {
  pairs,
  type Faq,
  type PairKey,
} from "@/lib/journeys";
import type { PublicService, Publications } from "@/lib/launch-rules";
import { cn } from "@/lib/utils";
import { JsonLd } from "@/components/seo/json-ld";

/**
 * The sections the interior pages are assembled from: a photograph, then a
 * plain answer. Each page chooses its own order and adds a section that only
 * it has, so the pages share a voice without reading as one template.
 *
 * No label above a heading, no numbered or icon boxes: a heading says what a
 * section is, and a row says what it holds.
 */

const heading = "font-display text-[clamp(2.25rem,1.5rem+2.4vw,3.75rem)] font-light leading-[1] tracking-[-0.03em]";

/* -------------------------------------------------------------------- Hero */

export type HeroAction = {
  href: string;
  label: string;
  /** Counted by the interaction counter when set. */
  service?: PublicService;
};

export function JourneyHero({
  title,
  lede,
  image,
  imagePosition,
  crumbs,
  primary,
  secondary,
  lang,
}: {
  title: string;
  lede: string;
  image: string;
  imagePosition?: string;
  crumbs: Crumb[];
  primary: HeroAction;
  secondary?: HeroAction;
  /** Set when the headline is not in English, e.g. "rw". */
  lang?: string;
}) {
  return (
    <PageHero title={<span lang={lang}>{title}</span>} lede={lede} crumbs={crumbs} image={image} imagePosition={imagePosition}>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button
          href={primary.href}
          variant="accent"
          size="lg"
          data-service={primary.service}
          data-placement={primary.service ? "SERVICE_REQUEST" : undefined}
        >
          {primary.label}
        </Button>
        {secondary ? (
          <Button
            href={secondary.href}
            variant="outline"
            size="lg"
            className="border-white/60 text-white hover:border-white hover:bg-white hover:text-forest-950"
          >
            {secondary.label}
          </Button>
        ) : null}
      </div>
    </PageHero>
  );
}

/* ----------------------------------------------------------------- Answers */

export type Answer = { title: string; body: React.ReactNode };

function AnswerRows({ items, stacked = false }: { items: readonly Answer[]; stacked?: boolean }) {
  return (
    <dl className="border-t border-current/20">
      {items.map((item) => (
        <div
          key={item.title}
          className={cn("grid gap-2 border-b border-current/20 py-6", !stacked && "sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-10 sm:py-7")}
        >
          <dt className="font-display text-[1.5rem] font-light leading-[1.15] tracking-[-0.015em]">{item.title}</dt>
          <dd className="leading-relaxed opacity-80">{item.body}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Plain answers in rows: the question on the left, the answer on the right.
 * With a photograph, it fills the left half of the screen to the edge.
 */
export function Answers({
  id,
  title,
  lede,
  items,
  image,
  imageAlt = "",
  imagePosition,
  tone = "paper",
  children,
}: {
  id?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  items: readonly Answer[];
  image?: string;
  imageAlt?: string;
  imagePosition?: string;
  tone?: "paper" | "mist" | "forest";
  /** Buttons or links under the rows. */
  children?: React.ReactNode;
}) {
  const ground = cn(tone === "mist" && "bg-bone-100", tone === "forest" && "on-dark bg-forest-950 text-white");
  if (image) {
    return (
      <section id={id} className={cn("scroll-mt-16 lg:grid lg:grid-cols-2", ground)}>
        <div className="photo-open relative aspect-[4/3] overflow-hidden bg-bone-200 lg:aspect-auto lg:min-h-[44rem]">
          <Image src={image} alt={imageAlt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" style={imagePosition ? { objectPosition: imagePosition } : undefined} />
        </div>
        <div className="flex flex-col justify-center px-5 py-14 sm:px-8 lg:px-16 lg:py-24 xl:px-24">
          <h2 className={heading}>{title}</h2>
          {lede ? <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed opacity-80">{lede}</p> : null}
          <div className="mt-10">
            <AnswerRows items={items} stacked />
          </div>
          {children}
        </div>
      </section>
    );
  }
  return (
    <section id={id} className={cn("scroll-mt-16 py-20 sm:py-28", ground)}>
      <Container wide className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className={heading}>{title}</h2>
          {lede ? <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed opacity-80">{lede}</p> : null}
        </div>
        <div>
          <AnswerRows items={items} />
          {children}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------- Story */

/** One idea, said large, over a photograph that opens as it is reached. */
export function Story({
  title,
  body,
  image,
  imageAlt,
  imagePosition,
  children,
}: {
  title: string;
  body: string[];
  image: string;
  imageAlt: string;
  imagePosition?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="pt-20 sm:pt-28">
      <Container wide className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <h2 className="max-w-[13ch] font-display text-[clamp(2.5rem,1.5rem+3.6vw,5rem)] font-light leading-[0.98] tracking-[-0.035em]">{title}</h2>
        <div className="max-w-xl space-y-5 text-[1.125rem] leading-relaxed text-[var(--ink-muted)] lg:pt-2">
          {body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {children}
        </div>
      </Container>
      <div className="photo-open relative mt-14 aspect-[4/3] overflow-hidden bg-bone-200 sm:mt-20 sm:aspect-[21/9]">
        <Image src={image} alt={imageAlt} fill sizes="100vw" className="object-cover" style={imagePosition ? { objectPosition: imagePosition } : undefined} />
      </div>
    </section>
  );
}

/** A photograph on one half of the screen, words on the other; `flip` puts the photograph on the right. */
export function Half({
  id,
  title,
  image,
  imageAlt = "",
  media,
  imagePosition,
  flip = false,
  as: Heading = "h2",
  children,
}: {
  id?: string;
  title: React.ReactNode;
  /** "h1" when this opens the page. */
  as?: "h1" | "h2";
  image?: string;
  imageAlt?: string;
  /** Shown instead of a photograph, such as a map. */
  media?: React.ReactNode;
  imagePosition?: string;
  flip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 lg:grid lg:grid-cols-2">
      <div className={cn("relative aspect-[4/3] overflow-hidden bg-bone-200 lg:aspect-auto lg:min-h-[38rem]", flip && "lg:order-2")}>
        {image ? (
          <Image src={image} alt={imageAlt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" style={imagePosition ? { objectPosition: imagePosition } : undefined} />
        ) : (
          media
        )}
      </div>
      <div className="flex flex-col justify-center px-5 py-12 sm:px-8 lg:px-16 lg:py-20 xl:px-24">
        <Heading className={heading}>{title}</Heading>
        {children}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- PairWith */

/** The other doors that belong on the same plan, as flush photographs. */
export function PairWith({
  keys,
  publications,
  title = "Add to the same plan",
}: {
  keys: PairKey[];
  publications: Publications;
  title?: string;
}) {
  const shown = keys
    .map((key) => pairs[key])
    .filter((pair) => publications[pair.service] !== "HIDDEN");
  if (shown.length === 0) return null;

  return (
    <section className="border-t border-[var(--line)] pt-20 sm:pt-28">
      <Container wide>
        <h2 className={heading}>{title}</h2>
      </Container>
      <FlushTiles
        className="mt-8 sm:mt-12"
        tiles={shown.map((pair) => ({ title: pair.title, label: pair.cta, href: pair.href, image: pair.image, service: pair.service }))}
      />
    </section>
  );
}

/* --------------------------------------------------------------------- FAQ */

export function FaqList({ items }: { items: readonly Faq[] }) {
  return (
    <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
      {/* The questions as shown, for search and answer engines (FAQPage). */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map(([question, answer]) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        }}
      />
      {items.map(([question, answer]) => (
        <details key={question} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-display text-[1.375rem] font-light leading-snug tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
            {question}
            <span
              aria-hidden
              className="shrink-0 text-2xl font-light leading-none transition-transform duration-300 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="-mt-2 mb-5 max-w-2xl text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">
            {answer}
          </p>
        </details>
      ))}
    </div>
  );
}

export function FaqSection({
  title = "Before you ask",
  items,
  children,
}: {
  title?: React.ReactNode;
  items: readonly Faq[];
  /** Extra links under the heading. */
  children?: React.ReactNode;
}) {
  return (
    <section className="py-20 sm:py-28">
      <Container wide className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <h2 className={heading}>{title}</h2>
          {children}
        </div>
        <FaqList items={items} />
      </Container>
    </section>
  );
}

/* ---------------------------------------------------------- RequestSection */

const defaultSteps = [
  ["Send your request", "Your dates, your party and what matters to you."],
  ["We check, then quote", "What is free, what is included and what it costs, in writing."],
  ["You decide", "Nothing is booked or charged until you accept the quote."],
] as const;

/** The request form, with what happens next beside it. */
export function RequestSection({
  id = "request",
  title,
  lede,
  steps = defaultSteps,
  children,
}: {
  id?: string;
  title: React.ReactNode;
  lede: string;
  steps?: readonly (readonly [string, string])[];
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 bg-bone-100 py-20 sm:py-28">
      <Container wide className="grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className={heading}>{title}</h2>
          <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{lede}</p>
          {/* A real sequence, so it is numbered. */}
          <ol className="mt-10 max-w-md border-t border-[var(--line-strong)]">
            {steps.map(([step, body], i) => (
              <li key={step} className="grid grid-cols-[2rem_minmax(0,1fr)] border-b border-[var(--line-strong)] py-4">
                <span aria-hidden className="tnum font-display text-xl font-light text-[var(--ink-muted)]">{i + 1}</span>
                <div>
                  <h3 className="text-[1.0625rem] font-semibold leading-snug [font-family:var(--font-sans)]">{step}</h3>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0">{children}</div>
      </Container>
    </section>
  );
}
