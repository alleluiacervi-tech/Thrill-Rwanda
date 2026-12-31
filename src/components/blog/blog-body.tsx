import Link from "next/link";
import { parseBlog, type Inline } from "@/lib/blog-text";

function Words({ parts }: { parts: Inline[] }) {
  return parts.map((part, i) => {
    if ("href" in part) {
      const className = "font-medium text-forest-800 underline underline-offset-4";
      return part.href.startsWith("/") ? (
        <Link key={i} href={part.href} className={className}>{part.text}</Link>
      ) : (
        <a key={i} href={part.href} rel="noopener" className={className}>{part.text}</a>
      );
    }
    return part.bold ? <strong key={i} className="font-semibold text-[var(--ink)]">{part.text}</strong> : part.text;
  });
}

/** A post's text. Shared by the public page and the editor's preview, so what the desk sees is what readers get. */
export function BlogBody({ body }: { body: string }) {
  return (
    <div className="text-[1.0625rem] leading-[1.75] text-[var(--ink)]">
      {parseBlog(body).map((block, i) => {
        switch (block.type) {
          case "h2":
            return <h2 key={i} className="mb-4 mt-12 text-subtitle first:mt-0"><Words parts={block.text} /></h2>;
          case "h3":
            return <h3 key={i} className="mb-2 mt-8 font-sans text-lg font-semibold first:mt-0"><Words parts={block.text} /></h3>;
          case "quote":
            return <blockquote key={i} className="my-10 text-balance font-display text-subtitle text-forest-900"><Words parts={block.text} /></blockquote>;
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List key={i} className={`my-6 space-y-2 pl-6 ${List === "ul" ? "list-disc" : "list-decimal"} marker:text-[var(--ink-faint)]`}>
                {block.items.map((item, n) => <li key={n}><Words parts={item} /></li>)}
              </List>
            );
          }
          case "img":
            return (
              <figure key={i} className="my-10">
                {/* Uploaded photos come from whichever store is configured, at their own shape. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.src} alt={block.alt} loading="lazy" decoding="async" className="h-auto w-full bg-bone-200" />
              </figure>
            );
          default:
            return <p key={i} className="my-6 first:mt-0"><Words parts={block.text} /></p>;
        }
      })}
    </div>
  );
}
