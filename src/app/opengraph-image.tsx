import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export const alt = "SignatureStudio — free professional email signature generator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #312E81 0%, #4F46E5 50%, #7C3AED 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, opacity: 0.85, letterSpacing: 1 }}>SignatureStudio</div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.1, marginTop: 24, maxWidth: 900 }}>
          Professional email signatures in minutes
        </div>
        <div style={{ display: "flex", fontSize: 30, marginTop: 28, opacity: 0.85 }}>
          Free · 10 templates · Gmail, Outlook, Apple Mail & Thunderbird
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginTop: 56,
            background: "white",
            color: "#111827",
            borderRadius: 20,
            padding: "28px 36px",
            width: 760,
          }}
        >
          <div style={{ display: "flex", width: 84, height: 84, borderRadius: 42, background: "#E0E7FF", marginRight: 28 }} />
          <div style={{ display: "flex", flexDirection: "column", borderLeft: "4px solid #4F46E5", paddingLeft: 28 }}>
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>Avery Morgan</div>
            <div style={{ display: "flex", fontSize: 22, color: "#6B7280", marginTop: 6 }}>Head of Partnerships · Northwind Studio</div>
            <div style={{ display: "flex", fontSize: 20, color: "#4F46E5", marginTop: 10 }}>avery@northwind.studio · northwind.studio</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
