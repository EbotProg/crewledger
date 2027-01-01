import { upload } from "@vercel/blob/client";

const REACH_TIMEOUT_MS = 8_000;
const UPLOAD_TIMEOUT_MS = 120_000;

/** There is no usable internet, as opposed to something being wrong. */
export class ConnectionError extends Error {}

/**
 * Whether the app's server answers. Phones also report being online on a Wi-Fi
 * that has no internet, as on a yacht at sea.
 */
export async function isReachable(): Promise<boolean> {
  try {
    const response = await fetch("/robots.txt", {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(REACH_TIMEOUT_MS),
    });
    return response.ok && !response.redirected;
  } catch {
    return false;
  }
}

/** Uploads a prepared photo straight to Vercel Blob and returns its URL. */
export async function uploadReceipt(
  receipt: File,
  folder: string,
): Promise<string> {
  // The upload itself keeps trying for minutes, so find out first.
  if (!(await isReachable())) throw new ConnectionError("No internet.");

  const extension = receipt.type.split("/")[1];
  const timeout = AbortSignal.timeout(UPLOAD_TIMEOUT_MS);
  try {
    const { url } = await upload(`${folder}receipt.${extension}`, receipt, {
      access: "private",
      contentType: receipt.type,
      handleUploadUrl: "/api/receipts/upload",
      abortSignal: timeout,
    });
    return url;
  } catch (error) {
    if (timeout.aborted || !(await isReachable())) {
      throw new ConnectionError("The connection dropped.");
    }
    console.error("Receipt upload failed", error);
    throw new Error("Could not upload the photo. Try again.");
  }
}
