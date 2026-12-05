import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSite } from "@/lib/settings";

export const alt = "Thrill Rwanda: trips to the Land of a Thousand Hills, and the air tickets to get there";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The link preview (WhatsApp, social, search) opens on the same frame as the
 * homepage film, so a shared link looks like the site it leads to.
 */
export default async function Image() {
  const [site, still] = await Promise.all([
    getSite(),
    readFile(join(process.cwd(), "public/media/film/og.jpg")).catch(() => null),
  ]);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background: "#0f3a2c",
        color: "#fdfbf7",
      }}
    >
      {still ? (
        <img
          src={`data:image/jpeg;base64,${still.toString("base64")}`}
          width={1200}
          height={630}
          alt=""
          style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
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
          background:
            "linear-gradient(90deg, rgba(6,20,15,0.88) 0%, rgba(6,20,15,0.6) 48%, rgba(6,20,15,0.1) 100%)",
        }}
      />
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 8, color: "#fccb1a" }}>
          {site.name.toUpperCase()}
        </div>
        <div style={{ display: "flex", fontSize: 72, marginTop: 36, lineHeight: 1.08, maxWidth: 720 }}>
          Trips to the Land of a Thousand Hills
        </div>
        <div style={{ display: "flex", marginTop: 44, gap: 16, fontSize: 28 }}>
          <div style={{ display: "flex", background: "#f8c300", color: "#0f3a2c", padding: "14px 28px", borderRadius: 999 }}>
            Rwanda trips
          </div>
          <div style={{ display: "flex", border: "2px solid rgba(255,255,255,0.6)", padding: "12px 26px", borderRadius: 999 }}>
            Air tickets
          </div>
        </div>
      </div>
    </div>,
    size,
  );
}
