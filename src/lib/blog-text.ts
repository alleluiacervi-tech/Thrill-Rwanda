/**
 * The light markup blog posts are written in. The editor's buttons insert it,
 * so nobody has to learn it: `## ` heading, `- ` and `1. ` lists, `> ` quote,
 * `![what it shows](address)` photo, `**bold**`, `[words](link)`.
 *
 * It is parsed to plain data and drawn by React (blog-body.tsx). Anything
 * that is not recognised stays as text, so HTML pasted in is shown, not run.
 */
export type Inline = { text: string; bold?: true } | { text: string; href: string };
export type BlogBlock =
  | { type: "h2" | "h3" | "p" | "quote"; text: Inline[] }
  | { type: "ul" | "ol"; items: Inline[][] }
  | { type: "img"; src: string; alt: string };

/** Links go to this site, to a secure address, or open an email or a call. */
export function safeHref(value: string): string | null {
  const href = value.trim();
  if (/^\/(?![/\\])\S*$/.test(href) || /^#[\w-]+$/.test(href)) return href;
  if (/^https:\/\/[^\s"<>\\]+$/i.test(href) || /^(mailto|tel):[^\s"<>]+$/i.test(href)) return href;
  return null;
}

/** Photos are ours or served over https. */
export const safeImage = (value: string) => {
  const src = safeHref(value);
  return src && (src.startsWith("/") || /^https:/i.test(src)) ? src : null;
};

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(/\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const href = match[3] ? safeHref(match[3]) : null;
    if (match[3] && !href) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push(href ? { text: match[2]!, href } : { text: match[1]!, bold: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

export function parseBlog(body: string): BlogBlock[] {
  const blocks: BlogBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: parseInline(paragraph.join(" ")) });
    paragraph = [];
  };
  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line);
    const src = image ? safeImage(image[2]!) : null;
    const item = /^(-|\d+\.)\s+(.+)$/.exec(line);
    const quote = /^>\s*(.+)$/.exec(line);
    if (!heading && !src && !item && !quote) {
      paragraph.push(line);
      continue;
    }
    flush();
    if (heading) blocks.push({ type: heading[1] === "##" ? "h2" : "h3", text: parseInline(heading[2]!) });
    else if (src) blocks.push({ type: "img", src, alt: image![1]!.trim() });
    else if (quote) blocks.push({ type: "quote", text: parseInline(quote[1]!) });
    else if (item) {
      const type = item[1] === "-" ? "ul" : "ol";
      const before = blocks.at(-1);
      // A blank line between two items does not start a new list.
      if (before?.type === type) before.items.push(parseInline(item[2]!));
      else blocks.push({ type, items: [parseInline(item[2]!)] });
    }
  }
  flush();
  return blocks;
}

/** Minutes to read, at 220 words a minute. */
export const readingMinutes = (body: string) => Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 220));
