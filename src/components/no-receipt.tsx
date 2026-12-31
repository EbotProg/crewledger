import { ReceiptText } from "lucide-react";

/** Takes the place of the photo, so the captain cannot miss it. */
export function NoReceipt({ reason }: { reason: string | null }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-dashed border-input bg-sand p-4">
      <ReceiptText className="mt-0.5 size-5" aria-hidden="true" />
      <div>
        <p className="text-sm font-semibold">No receipt</p>
        <p className="mt-0.5 text-sm break-words whitespace-pre-wrap">
          {reason}
        </p>
      </div>
    </div>
  );
}
