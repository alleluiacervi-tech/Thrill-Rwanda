import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/primitives";
import { ImigongoReveal, type RevealPhoto } from "@/components/layout/imigongo-reveal";
import s from "./reveal-offer.module.css";

export type OfferItem = {
  icon: LucideIcon;
  title: string;
  /** A few words, not a sentence to read. */
  body: string;
  links?: { href: string; label: string }[];
};

/**
 * A heading, one line and a short two-column list of what the desk does,
 * beside two photographs that open with the imigongo reveal. Phones read
 * heading, photographs, list.
 */
export function RevealOffer({ id, title, lede, items, main, inset, caption, className }: {
  id: string;
  title: string;
  lede: string;
  items: OfferItem[];
  main: RevealPhoto;
  inset: RevealPhoto;
  caption?: string;
  className?: string;
}) {
  return (
    <section className={className ? `${s.section} ${className}` : s.section} aria-labelledby={id}>
      <Container wide className={s.layout}>
        <div className={s.head}>
          <h2 id={id} className={s.title}>{title}</h2>
          <p className={s.lede}>{lede}</p>
        </div>
        <div className={s.media}>
          <ImigongoReveal main={main} inset={inset} caption={caption} />
        </div>
        <div className={s.copy}>
          <ul className={s.list}>
            {items.map(({ icon: Icon, title: name, body, links = [] }) => (
              <li key={name} className={s.item}>
                <span className={s.icon} aria-hidden><Icon /></span>
                <div>
                  <h3 className={s.itemTitle}>{name}</h3>
                  <p className={s.itemBody}>{body}</p>
                  {links.length > 0 && (
                    <p className={s.links}>
                      {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
