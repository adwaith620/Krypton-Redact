import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Krypton-Redact Forensic PDF Sanitization Workstation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F8F7F4",
          color: "#121316",
          padding: "64px",
          border: "1px solid #D6D3CD",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "24px",
            fontWeight: 700,
            letterSpacing: "-0.02em",
          }}
        >
          <div
            style={{
              width: "28px",
              height: "28px",
              backgroundColor: "#121316",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "14px",
                height: "4px",
                backgroundColor: "#B91C1C",
              }}
            />
          </div>
          <span>KRYPTON-REDACT</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Forensic PDF Redaction and Metadata Destruction
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#4B4E54",
              maxWidth: "860px",
              lineHeight: 1.4,
            }}
          >
            Inspect original and sanitized PDFs side by side with pixel-level
            destruction, metadata stripping, and human review sign-off.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "32px",
            fontSize: "18px",
            color: "#0F766E",
            fontWeight: 600,
          }}
        >
          <span>0 Surviving PII Bytes</span>
          <span>Metadata Stripped</span>
          <span>Xref Rebuilt</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
