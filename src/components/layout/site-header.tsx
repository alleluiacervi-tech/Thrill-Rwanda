"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Menu as MenuIcon, MessageCircle, Phone, Plus, UserRound, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { HeaderCurrency } from "@/components/currency/currency-picker";
import { usePageOffer } from "@/components/layout/page-offer-context";
import { useSite } from "@/components/layout/site-context";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { useSession } from "@/lib/auth-client";
import { visiblePath } from "@/lib/launch-rules";
import type { HeaderMenus, Menu, MenuFeature, MenuLink } from "@/lib/menus";
import { homeForRole } from "@/lib/session-routes";
import { artNav, blogNav, primaryNav } from "@/lib/site";
import { stayLink } from "@/lib/stays";
import { cn } from "@/lib/utils";

/**
 * The site header.
 *
 *  - Over a hero (`overHero`) the bar is clear; once the page moves, or a menu
 *    opens, it turns to paper with a hairline under it. It runs edge to edge.
 *  - Past the first screen it slides away while the visitor scrolls down to
 *    read and comes back the moment they scroll up, or tab into it.
 *  - Tours and Destinations open a full-width menu: names on the left, one
 *    large photograph on the right that follows the name under the pointer. The
 *    photographs load only when a menu is opened. A mouse opens it by hovering;
 *    the arrow beside the word opens it by keyboard and touch.
 *  - On phones the menu is a full screen: sections that open in place, and the
 *    two actions people come for, always in reach.
 */

/** Below this the header never hides: the hero and first section stay framed. */
const HIDE_AFTER_PX = 480;
/** Scroll this far in one direction before the header reacts, so a trembling thumb doesn't toggle it. */
const SCROLL_INTENT_PX = 8;

function useScrollState() {
  const [state, setState] = React.useState({ scrolled: false, hidden: false });
  React.useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      const moved = Math.abs(dy) >= SCROLL_INTENT_PX;
      setState((s) => {
        const scrolled = y > 24;
        let hidden = s.hidden;
        if (y < HIDE_AFTER_PX) hidden = false;
        else if (moved) hidden = dy > 0;
        return s.scrolled === scrolled && s.hidden === hidden ? s : { scrolled, hidden };
      });
      if (moved || y < HIDE_AFTER_PX) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return state;
}

type MenuKey = keyof HeaderMenus;

/** Sections a nav item stays lit for, besides its own path. */
const ALSO: Record<string, string[]> = {
  "/experiences": ["/tours", "/weddings", "/tembera-iwacu"],
  "/destinations": ["/national-parks"],
  "/events-business": ["/venues", "/corporate"],
};
const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
const isActive = (pathname: string, href: string) => [href, ...(ALSO[href] ?? [])].some((path) => under(pathname, path));

/** The menus as this visitor may see them: hidden services dropped, empty listings turned into a request. */
function useMenus(menus: HeaderMenus) {
  const { publications, listings } = useSite();
  const shown = (link: MenuLink) => visiblePath(link.href, publications) && (link.href !== artNav.href || listings.art);
  const tidy = (menu: Menu): Menu => ({
    ...menu,
    links: menu.links.filter(shown),
    feature: menu.feature && visiblePath(menu.feature.href, publications) ? menu.feature : undefined,
    aside: { ...menu.aside, links: menu.aside.links.filter(shown).map((link) => stayLink(link, listings.stays)) },
  });
  return {
    nav: primaryNav.filter((item) => visiblePath(item.href, publications)),
    menus: { "/experiences": tidy(menus["/experiences"]), "/destinations": tidy(menus["/destinations"]) } satisfies HeaderMenus,
  };
}

export function SiteHeader({ overHero = false, menus: allMenus }: { overHero?: boolean; menus: HeaderMenus }) {
  const site = useSite();
  const pathname = usePathname();
  const { nav, menus } = useMenus(allMenus);
  const lead = usePageOffer();
  const { scrolled, hidden } = useScrollState();
  const [open, setOpen] = React.useState(false);
  const [menu, setMenu] = React.useState<MenuKey | null>(null);
  const { data: session, isPending } = useSession();

  const tall = overHero && !scrolled;
  const clear = tall && !menu;
  const accountHref = session ? homeForRole(session.user.role) : "/sign-in";
  const firstName = session?.user.name?.split(" ")[0];

  // Lock background scroll while the phone menu is open. (It closes via each
  // link's onClick rather than by reacting to a pathname change: setState in
  // an effect body causes a cascading render.)
  React.useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  /* ----- the wide menus: hover intent for a mouse, a button for everyone else ----- */
  const timer = React.useRef(0);
  const header = React.useRef<HTMLElement>(null);
  const later = (next: MenuKey | null, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMenu(next), delay);
  };
  const closeNow = React.useCallback(() => {
    window.clearTimeout(timer.current);
    setMenu(null);
  }, []);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  React.useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Someone reading inside the menu goes back to the button that opened it.
      if (document.getElementById(`menu-${menu.slice(1)}`)?.contains(document.activeElement)) {
        document.getElementById(`menu-button-${menu.slice(1)}`)?.focus();
      }
      closeNow();
    };
    // A finger has no pointer-leave: tapping the page closes the menu.
    const onPointer = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) closeNow();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [menu, closeNow]);

  const tucked = hidden && !open && !menu;
  // Stable, so the menu's focus handling doesn't re-run on every header render.
  const closeMenu = React.useCallback(() => setOpen(false), []);

  return (
    <>
      {/* The page steps back while a menu is open. */}
      <div
        aria-hidden
        className={cn("pointer-events-none fixed inset-0 z-40 hidden bg-forest-950/35 transition-opacity duration-300 nav:block", menu ? "opacity-100" : "opacity-0")}
      />

      <header
        ref={header}
        onPointerLeave={(e) => e.pointerType === "mouse" && later(null, 180)}
        onBlur={(e) => {
          if (menu && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) closeNow();
        }}
        className={cn(
          // No overflow clipping here: the menus hang below the header's edge.
          "sticky top-0 z-50 transition-[transform,background-color,border-color] duration-500 [transition-timing-function:var(--ease-out-expo)] focus-within:translate-y-0",
          tucked ? "-translate-y-[110%]" : "translate-y-0",
          clear ? "on-dark border-b border-transparent" : "border-b border-[var(--line)] bg-[var(--paper)]",
        )}
      >
        <Container wide>
          {/* Height is load-bearing: every overHero page cancels it with
              `-mt-[4.5rem] lg:-mt-24`. Change one side, change both. */}
          <div className={cn("-mb-px flex items-center justify-between gap-4 transition-[height] duration-500", tall ? "h-[4.5rem] lg:h-24" : "h-[4.5rem]")}>
            <Link href="/" aria-label={`${site.name} home`} className="shrink-0">
              <Logo tone={clear ? "dark" : "light"} className={cn("transition-[height] duration-500", tall ? "h-9 lg:h-11" : "h-8 lg:h-10")} />
            </Link>

            <nav aria-label="Primary" className="hidden h-full items-stretch nav:flex">
              {[...nav, ...(site.listings.blog ? [blogNav] : []), ...(site.listings.art ? [artNav] : [])].map((item) => {
                const active = isActive(pathname, item.href);
                const key = item.href in menus ? (item.href as MenuKey) : null;
                const isOpen = key !== null && menu === key;
                return (
                  <div
                    key={item.href}
                    // The art gallery is also in the Tours menu: the bar has room for it only on a wide screen.
                    className={cn("relative flex items-center", item.href === artNav.href && "hidden min-[100rem]:flex")}
                    onPointerEnter={(e) => e.pointerType === "mouse" && later(key, menu ? 60 : 110)}
                  >
                    <Link
                      href={item.href}
                      onClick={closeNow}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-11 items-center whitespace-nowrap px-2 text-[0.9375rem] font-medium min-[80rem]:px-2.5 transition-colors duration-300 min-[90rem]:px-3.5",
                        "after:absolute after:inset-x-2 min-[80rem]:after:inset-x-2.5 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 hover:after:scale-x-100 min-[90rem]:after:inset-x-3.5",
                        clear ? "text-white/90 hover:text-white" : "text-bone-800 hover:text-forest-900",
                        (active || isOpen) && "after:scale-x-100",
                        key && "pr-1 after:right-1 min-[90rem]:pr-1 min-[90rem]:after:right-1",
                      )}
                    >
                      {item.label}
                    </Link>
                    {key ? (
                      <button
                        type="button"
                        id={`menu-button-${key.slice(1)}`}
                        aria-label={`${item.label} menu`}
                        aria-expanded={isOpen}
                        aria-controls={`menu-${key.slice(1)}`}
                        onClick={() => {
                          window.clearTimeout(timer.current);
                          setMenu(isOpen ? null : key);
                        }}
                        className={cn("grid h-11 w-6 place-items-center", clear ? "text-white/80" : "text-bone-700")}
                      >
                        <ChevronDown aria-hidden className={cn("size-3.5 transition-transform duration-300", isOpen && "rotate-180")} />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </nav>

            <div className="flex items-center gap-1 sm:gap-2">
              <HeaderCurrency className={cn("hidden md:inline-flex nav:px-2", clear ? "text-white/90" : "text-bone-800")} />
              {/* `isPending` keeps the link from flickering between the signed-out and signed-in label on first paint. */}
              <Link
                href={accountHref}
                className={cn(
                  "hidden h-11 items-center gap-2 px-2 text-[0.8125rem] font-medium transition-colors duration-300 sm:inline-flex",
                  isPending && "pointer-events-none opacity-0",
                  clear ? "text-white/90 hover:text-white" : "text-bone-800 hover:text-forest-900",
                )}
              >
                <UserRound aria-hidden className="size-[1.125rem]" />
                <span className="nav:sr-only min-[90rem]:not-sr-only">{session ? (firstName ?? "Account") : "Sign in"}</span>
              </Link>
              <Button href={lead.href} variant="accent" size="sm" data-service={lead.service ?? "OTHER"} data-placement="HEADER" className="font-semibold max-sm:px-3.5">
                {lead.short ? (
                  <>
                    <span className="sm:hidden nav:inline min-[90rem]:hidden">{lead.short}</span>
                    <span className="hidden sm:inline nav:hidden min-[90rem]:inline">{lead.label}</span>
                  </>
                ) : (
                  lead.label
                )}
              </Button>
              {/* Phones: one tap to call. WhatsApp is the floating button on every page. */}
              {site.contact.phoneHref ? (
                <a
                  href={site.contact.phoneHref}
                  aria-label={`Call ${site.contact.phone}`}
                  className={cn("hidden size-11 place-items-center min-[375px]:grid sm:hidden", clear ? "text-bone-50" : "text-forest-900")}
                >
                  <Phone className="size-[1.125rem]" aria-hidden />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
                aria-controls="site-menu"
                className={cn("-mr-2 grid size-11 place-items-center nav:hidden", clear ? "text-bone-50" : "text-forest-900")}
              >
                <MenuIcon className="size-5" aria-hidden />
              </button>
            </div>
          </div>
        </Container>

        {(Object.keys(menus) as MenuKey[])
          .filter((key) => nav.some((item) => item.href === key))
          .map((key) => (
            <WideMenu
              key={key}
              id={`menu-${key.slice(1)}`}
              menu={menus[key]}
              open={menu === key}
              onNavigate={closeNow}
              onEnter={() => window.clearTimeout(timer.current)}
            />
          ))}
      </header>

      <PhoneMenu
        open={open}
        onClose={closeMenu}
        pathname={pathname}
        nav={[...nav, ...(site.listings.blog ? [blogNav] : []), ...(site.listings.art ? [artNav] : [])]}
        menus={menus}
        accountHref={accountHref}
        accountLabel={session ? "My account" : "Sign in"}
      />
    </>
  );
}

/* ---------------------------------------------------------- Wide menu */

function WideMenu({ id, menu, open, onNavigate, onEnter }: { id: string; menu: Menu; open: boolean; onNavigate: () => void; onEnter: () => void }) {
  const pictured = menu.links.filter((link) => link.image);
  const [current, setCurrent] = React.useState(pictured[0]?.href);
  // Photographs already asked for stay mounted, so going back to a name is instant.
  const [asked, setAsked] = React.useState<string[]>([]);
  const show = (link: MenuLink) => {
    if (!link.image) return;
    setCurrent(link.href);
    setAsked((list) => (list.includes(link.href) ? list : [...list, link.href]));
  };
  const now = pictured.find((link) => link.href === current);

  return (
    <div
      id={id}
      inert={!open}
      onPointerEnter={onEnter}
      className={cn(
        "absolute inset-x-0 top-full hidden max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] transition-[opacity,visibility] duration-300 nav:block",
        open ? "visible opacity-100" : "invisible opacity-0",
      )}
    >
      <Container wide className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)_minmax(0,1.7fr)] gap-12 py-10">
        <div>
          <p className="text-sm text-[var(--ink-muted)]">{menu.title}</p>
          <ul className="mt-4">
            {menu.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={onNavigate}
                  onPointerEnter={() => show(link)}
                  onFocus={() => show(link)}
                  className="block border-b border-[var(--line)] py-2.5 font-display text-[1.75rem] leading-tight text-forest-950 underline-offset-[0.2em] hover:underline focus-visible:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={menu.all.href} onClick={onNavigate} className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-forest-800">
            {menu.all.label}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div>
          <p className="text-sm text-[var(--ink-muted)]">{menu.aside.title}</p>
          <ul className="mt-5 space-y-3.5">
            {menu.aside.links.map((link) => (
              <li key={link.label}>
                <Link href={link.href} onClick={onNavigate} className="text-[0.9375rem] text-forest-950 underline-offset-4 hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative min-h-[22rem] overflow-hidden bg-forest-900">
          {open || asked.length
            ? pictured
                .filter((link) => link.href === current || asked.includes(link.href))
                .map((link) => (
                  <Image
                    key={link.href}
                    src={link.image!}
                    alt=""
                    fill
                    sizes="44vw"
                    className={cn("object-cover transition-opacity duration-500", link.href === current ? "opacity-100" : "opacity-0")}
                    style={link.position ? { objectPosition: link.position } : undefined}
                  />
                ))
            : null}
          <span aria-hidden className="scrim-b absolute inset-x-0 bottom-0 h-1/2" />
          <p aria-hidden className="on-media absolute inset-x-6 bottom-5 text-white">
            <span className="block font-display text-2xl">{now?.label}</span>
            <span className="mt-1 block text-sm text-white/90">{now?.line}</span>
          </p>
        </div>
      </Container>
      {menu.feature ? (
        <Link href={menu.feature.href} onClick={onNavigate} className="on-dark group block bg-[#3b1c10] transition-colors duration-300 hover:bg-[#4a2414]">
          <Container wide className="flex items-center gap-8">
            <span className="relative -ml-5 h-24 w-40 shrink-0 self-stretch overflow-hidden sm:-ml-8">
              {open ? <Image src={menu.feature.image} alt="" fill sizes="160px" className="object-cover" /> : null}
            </span>
            <span lang="rw" className="shrink-0 font-display text-[2rem] leading-none text-white">{menu.feature.name}</span>
            <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug text-white/85">
              &ldquo;{menu.feature.meaning}.&rdquo; {menu.feature.line}
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#ecdcc4]">
              {menu.feature.cta}
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </Container>
        </Link>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------- Phone menu */

function PhoneMenu({
  open,
  onClose,
  pathname,
  nav,
  menus,
  accountHref,
  accountLabel,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
  nav: readonly { label: string; href: string }[];
  menus: HeaderMenus;
  accountHref: string;
  accountLabel: string;
}) {
  const site = useSite();
  const lead = usePageOffer();
  const { phone, phoneHref, whatsapp } = site.contact;
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const [group, setGroup] = React.useState<string | null>(null);

  // A real dialog: focus moves in, Escape closes, focus returns to the menu button.
  React.useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const sheet = sheetRef.current;
    sheet?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !sheet) return;
      const items = [...sheet.querySelectorAll<HTMLElement>("a, button, select")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open, onClose]);

  const essentials = menus["/experiences"].aside;
  const rows: { label: string; href?: string; links?: MenuLink[]; feature?: MenuFeature }[] = [
    ...nav.map((item) => {
      const menu = item.href in menus ? menus[item.href as MenuKey] : null;
      return menu ? { label: item.label, href: item.href, links: [menu.all, ...menu.links], feature: menu.feature } : { label: item.label, href: item.href };
    }),
    {
      label: essentials.title,
      links: [
        ...essentials.links.filter((link) => link.href !== artNav.href),
        { label: "Travel guides", href: "/guides" },
        { label: "How it works", href: "/how-it-works" },
        { label: "Contact", href: "/contact" },
      ],
    },
  ];

  /* Three fixed parts: a top bar, a list that scrolls on its own, and an action
     bar that is always on screen, however short the phone. */
  return (
    <div
      id="site-menu"
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "on-dark fixed inset-0 z-[70] flex flex-col overflow-hidden bg-forest-950 text-bone-50 transition-[opacity,visibility] duration-200 ease-out nav:hidden",
        open ? "visible opacity-100" : "pointer-events-none invisible opacity-0",
      )}
    >
      <Container className="flex h-[4.5rem] shrink-0 items-center justify-between">
        <Link href="/" onClick={onClose} aria-label="Home">
          <Logo tone="dark" className="h-9" />
        </Link>
        <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 grid size-11 place-items-center">
          <X className="size-6" aria-hidden />
        </button>
      </Container>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <Container className="pb-8 pt-2">
          <nav aria-label="Sections">
            <ul>
              {rows.map((row) => {
                const active = row.href ? isActive(pathname, row.href) : false;
                const expanded = group === row.label;
                const name = "flex min-h-[3.75rem] w-full items-center justify-between gap-4 text-left font-display text-[1.75rem] leading-tight";
                const id = `phone-${row.label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
                return (
                  <li key={row.label} className="border-b border-white/15">
                    {row.links ? (
                      <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setGroup(expanded ? null : row.label)} className={cn(name, active && "text-sun-300")}>
                        {row.label}
                        <Plus aria-hidden className={cn("size-5 shrink-0 transition-transform duration-300", expanded && "rotate-45")} />
                      </button>
                    ) : (
                      <Link href={row.href!} onClick={onClose} aria-current={active ? "page" : undefined} className={cn(name, active && "text-sun-300")}>
                        {row.label}
                      </Link>
                    )}
                    {row.links ? (
                      <ul id={id} hidden={!expanded} className="pb-4">
                        {expanded
                          ? row.links.map((link) => (
                              <li key={link.label}>
                                <Link href={link.href} onClick={onClose} aria-current={pathname === link.href ? "page" : undefined} className="flex min-h-12 items-center gap-4 text-[1.0625rem] text-forest-100">
                                  {link.image ? (
                                    <span className="relative h-9 w-12 shrink-0 overflow-hidden bg-forest-800">
                                      <Image src={link.image} alt="" fill sizes="48px" className="object-cover" style={link.position ? { objectPosition: link.position } : undefined} />
                                    </span>
                                  ) : null}
                                  {link.label}
                                </Link>
                              </li>
                            ))
                          : null}
                        {expanded && row.feature ? (
                          <li className="mt-3">
                            <Link href={row.feature.href} onClick={onClose} className="flex items-stretch gap-4 bg-[#3b1c10]">
                              <span className="relative w-24 shrink-0 overflow-hidden">
                                <Image src={row.feature.image} alt="" fill sizes="96px" className="object-cover" />
                              </span>
                              <span className="py-4 pr-4">
                                <span lang="rw" className="block font-display text-2xl leading-none text-white">{row.feature.name}</span>
                                <span className="mt-2 block text-sm leading-snug text-white/85">{row.feature.line}</span>
                              </span>
                            </Link>
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </nav>
        </Container>
      </div>

      {/* Always on screen: the two actions people open the menu for, and a way to talk to someone. */}
      <div className="shrink-0 border-t border-white/15 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4">
        <Container>
          <div className="grid grid-cols-[1.4fr_1fr] gap-3">
            <Button href={lead.href} variant="accent" onClick={onClose} data-service={lead.service ?? "OTHER"} data-placement="HEADER" className="h-12 px-4">
              {lead.short ?? lead.label}
            </Button>
            <Button href={accountHref} variant="outline" onClick={onClose} className="h-12 border-white/30 px-4 text-bone-50 hover:bg-bone-50 hover:text-forest-900">
              {accountLabel}
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-forest-100">
            {phone ? (
              <a href={phoneHref} className="inline-flex min-h-11 items-center gap-2 px-3">
                <Phone aria-hidden className="size-4" />
                {phone}
              </a>
            ) : null}
            {whatsapp ? (
              <a href={whatsapp} className="inline-flex min-h-11 items-center gap-2 px-3">
                <MessageCircle aria-hidden className="size-4" />
                WhatsApp
              </a>
            ) : null}
            <HeaderCurrency className="min-h-11" />
          </div>
        </Container>
      </div>
    </div>
  );
}
