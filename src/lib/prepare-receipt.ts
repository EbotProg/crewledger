import { RECEIPT_MAX_BYTES, RECEIPT_TYPES } from "@/lib/receipts";

const SHRINK_ABOVE_BYTES = 1024 * 1024;
const MAX_EDGE = 2200;

/**
 * Turns the chosen photo into something quick to upload and easy to view.
 * Large photos and HEIC files become JPEGs when this browser can read them;
 * otherwise the original is kept. Throws a message for the user if unusable.
 */
export async function prepareReceipt(file: File): Promise<File> {
  // Some browsers leave the type of HEIC files empty.
  const type =
    file.type || (/\.heic$/i.test(file.name) ? "image/heic" : "unknown");
  if (!RECEIPT_TYPES.includes(type)) {
    throw new Error("Use a JPEG, PNG, WebP or HEIC photo.");
  }

  const original = new File([file], file.name, { type });
  const shrunk =
    type === "image/heic" || file.size > SHRINK_ABOVE_BYTES
      ? await toJpeg(original)
      : null;
  const receipt = shrunk ?? original;
  if (receipt.size > RECEIPT_MAX_BYTES) {
    throw new Error("The photo is larger than 8 MB. Choose a smaller one.");
  }
  return receipt;
}

async function toJpeg(file: File): Promise<File | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency; without this, clear areas turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  return blob && new File([blob], "receipt.jpg", { type: "image/jpeg" });
}
