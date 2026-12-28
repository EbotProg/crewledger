import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { getCurrentMember } from "@/lib/auth-guards";
import {
  RECEIPT_MAX_BYTES,
  RECEIPT_TYPES,
  receiptFolder,
} from "@/lib/receipts";

/**
 * Hands out a short-lived token so the browser uploads straight to Vercel
 * Blob. Vercel caps request bodies at 4.5 MB, below our 8 MB receipt limit.
 */
export async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(receiptFolder(member))) {
          throw new Error("Wrong upload folder.");
        }
        return {
          allowedContentTypes: RECEIPT_TYPES,
          maximumSizeInBytes: RECEIPT_MAX_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Receipt upload was refused", error);
    return NextResponse.json({ error: "Upload refused." }, { status: 400 });
  }
}
