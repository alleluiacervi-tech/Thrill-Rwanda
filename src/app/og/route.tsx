import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_PHOTOS, type OgPhoto } from "@/lib/seo";
import { site } from "@/lib/site";

/**
 * The link preview for one page: its own title over one of our own
 * photographs (src/lib/seo.ts). The photo is chosen from a fixed list, so
 * the query cannot make this read any other file.
 */
// Literal paths, so the server bundle carries these four files and not the whole public folder.
const PHOTO: Record<OgPhoto, () => Promise<Buffer>> = {
  film: () => readFile(join(process.cwd(), "public/media/film/og.jpg")),
  volcanoes: () => readFile(join(process.cwd(), "public/media/photos/volcanoes-trek.jpeg")),
  summit: () => readFile(join(process.cwd(), "public/media/photos/volcanoes-summit-mist.jpeg")),
  kigali: () => readFile(join(process.cwd(), "public/media/photos/kigali-convention-centre-night.jpeg")),
};

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const title = (query.get("title") ?? site.name).slice(0, 110);
  const kicker = (query.get("kicker") ?? site.name).slice(0, 60);
  const key = query.get("photo");
  const photo: OgPhoto = OG_PHOTOS.find((name) => name === key) ?? "film";
  const still = await PHOTO[photo]().catch(() => null);

  return new ImageResponse(
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: "#0f3a2c", color: "#fdfbf7" }}>
      {still ? (
        // ImageResponse renders plain <img>; next/image does not apply here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`data:image/jpeg;base64,${still.toString("base64")}`}
          width={1200}
          height={630}
          alt=""
          style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover" }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 1200,
          height: 630,
          display: "flex",
          background: "linear-gradient(90deg, rgba(6,20,15,0.92) 0%, rgba(6,20,15,0.72) 55%, rgba(6,20,15,0.25) 100%)",
        }}
      />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "80px", width: "100%" }}>
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 6, color: "#fccb1a" }}>{kicker.toUpperCase()}</div>
        <div style={{ display: "flex", fontSize: title.length > 60 ? 56 : 68, marginTop: 30, lineHeight: 1.1, maxWidth: 900 }}>{title}</div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 26, color: "rgba(253,251,247,0.85)" }}>{new URL(site.url).host} · Kigali travel desk</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" },
    },
  );
}
