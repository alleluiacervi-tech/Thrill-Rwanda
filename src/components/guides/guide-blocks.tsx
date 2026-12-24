import Link from "next/link";
import { factDate, type Fact } from "@/lib/facts";
import { textParts, type GuideBlock, type GuideSection } from "@/lib/guides";

/**
 * A guide's text on the page. A string whose fact is withheld renders
 * nothing, so an expired figure never appears: its sentence, list item or
 * table row goes with it.
 */

const linkClass = "underline underline-offset-4";

export function GuideText({ text, facts }: { text: string; facts: Fact[] }) {
  const parts = textParts(text, facts);
  if (!parts) return null;
  return (
    <>
      {parts.map((part, i) =>
        "href" in part ? (
          part.href.startsWith("/") ? (
            <Link key={i} href={part.href} className={linkClass}>{part.text}</Link>
          ) : (
            <a key={i} href={part.href} rel="noopener" className={linkClass}>{part.text}</a>
          )
        ) : (
          part.text
        ),
      )}
    </>
  );
}

const shown = (text: string, facts: Fact[]) => textParts(text, facts) !== null;

/** A two-column table fits a phone; wider ones scroll sideways inside their own box. */
const TABLE_MIN_WIDTH: Record<number, string> = { 2: "", 3: "min-w-[24rem]" };

function Block({ block, facts }: { block: GuideBlock; facts: Fact[] }) {
  if ("p" in block) {
    return shown(block.p, facts) ? <p className="mt-4"><GuideText text={block.p} facts={facts} /></p> : null;
  }
  if ("list" in block || "steps" in block) {
    const items = ("list" in block ? block.list : block.steps).filter((item) => shown(item, facts));
    if (!items.length) return null;
    const List = "list" in block ? "ul" : "ol";
    return (
      <List className={`mt-4 space-y-2 pl-5 ${"list" in block ? "list-disc" : "list-decimal"}`}>
        {items.map((item) => (
          <li key={item}><GuideText text={item} facts={facts} /></li>
        ))}
      </List>
    );
  }
  if ("table" in block) {
    const rows = block.table.rows.filter((row) => row.every((cell) => shown(cell, facts)));
    if (!rows.length) return null;
    return (
      <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label={block.table.head.join(", ")}>
        <table className={`w-full text-left text-sm ${TABLE_MIN_WIDTH[block.table.head.length] ?? "min-w-[32rem]"}`}>
          <thead>
            <tr className="border-b border-[var(--line-strong)]">
              {block.table.head.map((cell, i) => (
                <th key={i} scope="col" className="py-2 pr-4 font-semibold">{cell}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-b border-[var(--line)] align-top">
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="py-3 pr-4 font-normal"><GuideText text={cell} facts={facts} /></th>
                  ) : (
                    <td key={i} className="tnum py-3 pr-4"><GuideText text={cell} facts={facts} /></td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const quoted = facts.find((f) => f.key === block.quote);
  if (!quoted) return null;
  return (
    <figure className="mt-6 border-l-2 border-[var(--line-strong)] pl-5">
      <blockquote cite={quoted.sourceUrl} className="text-[1.0625rem] leading-relaxed">“{quoted.quote}”</blockquote>
      <figcaption className="mt-2 text-sm text-[var(--ink-faint)]">
        <a href={quoted.sourceUrl} rel="noopener" className={linkClass}>{quoted.sourceName}</a>. Read {factDate(quoted.verifiedAt)}.
        {quoted.note ? ` ${quoted.note}` : ""}
      </figcaption>
    </figure>
  );
}

/** True when the section still has something to say with the facts available. */
function hasContent(section: GuideSection, facts: Fact[]) {
  return section.blocks.some((block) => {
    if ("p" in block) return shown(block.p, facts);
    if ("list" in block) return block.list.some((item) => shown(item, facts));
    if ("steps" in block) return block.steps.some((item) => shown(item, facts));
    if ("table" in block) return block.table.rows.some((row) => row.every((cell) => shown(cell, facts)));
    return facts.some((f) => f.key === block.quote);
  });
}

export function GuideSections({ sections, facts }: { sections: GuideSection[]; facts: Fact[] }) {
  return (
    <>
      {sections
        .filter((section) => hasContent(section, facts))
        .map((section) => (
          <section key={section.heading}>
            <h2 className="mt-12 text-display-sm">{section.heading}</h2>
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} facts={facts} />
            ))}
          </section>
        ))}
    </>
  );
}
