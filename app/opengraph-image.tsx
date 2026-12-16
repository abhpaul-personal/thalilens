import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "ThaliLens — honest calories and protein for Indian home food, a product demo by Abhijit Paul";

// Built from the real logo icon and public/demo-poster.jpg, on the app's
// own cream background — not a generic template OG card.
export default async function Image() {
  const [logoBuf, posterBuf] = await Promise.all([
    readFile(path.join(process.cwd(), "public", "apple-touch-icon-180.png")),
    readFile(path.join(process.cwd(), "public", "demo-poster.jpg")),
  ]);
  const logoSrc = `data:image/png;base64,${logoBuf.toString("base64")}`;
  const posterSrc = `data:image/jpeg;base64,${posterBuf.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#FBF7EF",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "620px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "28px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} width={64} height={64} style={{ borderRadius: "16px" }} alt="" />
            <span style={{ fontSize: "40px", fontWeight: 700, color: "#1F5C4A" }}>ThaliLens</span>
          </div>
          <div style={{ display: "flex", fontSize: "44px", fontWeight: 700, color: "#2B2420", lineHeight: 1.15, marginBottom: "20px" }}>
            Honest calories and protein for Indian home food
          </div>
          <div style={{ display: "flex", fontSize: "26px", color: "#6B6056" }}>
            A B2C AI product case study by Abhijit Paul
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              width: "340px",
              height: "502px",
              borderRadius: "32px",
              overflow: "hidden",
              border: "6px solid #1F5C4A",
              boxShadow: "0 20px 40px rgba(31,92,74,0.25)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={posterSrc}
              width={340}
              height={502}
              style={{ objectFit: "cover", objectPosition: "top" }}
              alt=""
            />
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
