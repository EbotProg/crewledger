export const RECEIPT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
];
export const RECEIPT_MAX_BYTES = 8 * 1024 * 1024;

/** Every member uploads into a folder of their own. */
export function receiptFolder(member: { vesselId: string; userId: string }) {
  return `receipts/${member.vesselId}/${member.userId}/`;
}

/**
 * Where the app serves an expense's photo. The file name is unique per upload,
 * so a replaced photo gets a new address and browsers do not show the old one.
 * Null when the expense has no receipt.
 */
export function receiptSrc(expense: { id: string; receiptUrl: string | null }) {
  if (!expense.receiptUrl) return null;
  const fileName = new URL(expense.receiptUrl).pathname.split("/").pop() ?? "";
  return `/api/receipts/${expense.id}?v=${encodeURIComponent(fileName)}`;
}
