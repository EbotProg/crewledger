import { ImageResponse } from "next/og";

export const alt = "Crewledger. Charter accounts done before the last night.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture shown when a link to the site is shared. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        backgroundColor: "#0E4F4A",
        color: "#FFFFFF",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <svg width="80" height="80" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="14" fill="#FFFFFF" />
          <path
            d="M32 12v30M32 16l14 22H32z"
            fill="#0E4F4A"
            stroke="#0E4F4A"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M14 47c6 5 12 5 18 0 6 5 12 5 18 0"
            fill="none"
            stroke="#0F9D8A"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
        <div style={{ fontSize: 44 }}>Crewledger</div>
      </div>
      <div style={{ fontSize: 84, lineHeight: 1.1, maxWidth: 960 }}>
        Charter accounts done before the last night.
      </div>
      <div style={{ fontSize: 34, color: "#E3C98F" }}>
        Receipts, currencies and APA balance for yacht crews
      </div>
    </div>,
    size,
  );
}
