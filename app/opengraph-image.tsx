import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME}: ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Generated at build time, no image asset needed. Swap for a designed image later.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #0f766e 0%, #134e4a 100%)",
          color: "white",
        }}
      >
        <div style={{ fontSize: 34, opacity: 0.8, letterSpacing: 6 }}>LEARN · BUILD · COLLABORATE</div>
        <div style={{ fontSize: 112, fontWeight: 800, marginTop: 24 }}>{SITE_NAME}</div>
        <div style={{ fontSize: 48, marginTop: 16, opacity: 0.95 }}>{SITE_TAGLINE}</div>
      </div>
    ),
    size,
  );
}
