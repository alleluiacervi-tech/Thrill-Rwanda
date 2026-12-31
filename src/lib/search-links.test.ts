import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { allDestinations, placeForRouteSlug, routePath } from "./flight-destinations";
import { GUIDES } from "./guides";
import { footerNav } from "./site";

/**
 * Internal linking rules (search brief §6.5, §7), checked over the source:
 *  - no link to a filter, search or retired URL that duplicates an entity page
 *  - every hub a generated page hangs from is linked from somewhere else
 */

const ROOT = join(process.cwd(), "src");
const files: string[] = [];
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === "generated" || name === "admin" || name === "dashboard") continue;
      walk(path);
    } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) files.push(path);
  }
})(ROOT);
const sources = files.map((path) => ({ path: relative(ROOT, path), text: readFileSync(path, "utf8") }));

/** Every href value written in the source, as text. */
function hrefs() {
  const found: { file: string; href: string }[] = [];
  for (const { path, text } of sources) {
    for (const match of text.matchAll(/href=(?:"([^"]+)"|\{`([^`]+)`\}|\{"([^"]+)"\})/g)) {
      found.push({ file: path, href: match[1] ?? match[2] ?? match[3] ?? "" });
    }
  }
  return found;
}

const FORBIDDEN = [
  { pattern: /^\/tours\?/, why: "a /tours filter URL; link the clean page instead" },
  { pattern: /[?&](destination|q)=/, why: "a destination or search parameter" },
  { pattern: /^\/events-business\?/, why: "a venue parameter; link /venues/{slug}" },
  { pattern: /^\/flights\/to\//, why: "the retired /flights/to/{iata} URL; use routePath()" },
];

describe("internal links", () => {
  it("never point at a parameter or retired URL that duplicates an entity page", () => {
    const bad = hrefs().flatMap(({ file, href }) =>
      FORBIDDEN.filter((rule) => rule.pattern.test(href)).map((rule) => `${file}: ${href} (${rule.why})`),
    );
    expect(bad).toEqual([]);
  });

  it("give every route one clean URL", () => {
    for (const place of allDestinations) {
      const path = routePath(place);
      expect(path).toMatch(/^\/flights\/kigali-to-[a-z0-9-]+$/);
      expect(placeForRouteSlug(path.replace("/flights/", ""))?.code).toBe(place.code);
    }
    expect(new Set(allDestinations.map(routePath)).size).toBe(allDestinations.length);
  });

  it("link every hub from somewhere other than itself (no orphans)", () => {
    const hubs = ["/venues", "/guides", "/updates", "/flights/cheap-flights-from-kigali", "/data/kigali-airfare-index"];
    const footer = Object.values(footerNav).flat().map((link) => link.href as string);
    for (const hub of hubs) {
      const ownPage = `app${hub}/page.tsx`;
      const linked =
        footer.includes(hub) ||
        sources.some(({ path, text }) => path !== ownPage && (text.includes(`href="${hub}"`) || text.includes(`href="${hub}#`) || text.includes(`href={\`${hub}`)));
      expect(linked, hub).toBe(true);
    }
    for (const guide of GUIDES) expect(guide.bookable.length, guide.slug).toBeGreaterThanOrEqual(2);
  });
});
