import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** The home screen icon. Phones round the corners themselves. */
export default function AppleIcon() {
  return new ImageResponse(
    <svg width="512" height="512" viewBox="0 0 64 64">
      <rect width="64" height="64" fill="#0B1F3A" />
      <path
        d="M32 12v30M32 16l14 22H32z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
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
    </svg>,
    size,
  );
}
