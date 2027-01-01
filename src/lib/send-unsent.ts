import { sendExpense } from "@/app/app/expenses/actions";
import {
  deleteUnsent,
  getUnsent,
  listUnsent,
  putUnsent,
  unsentLock,
} from "@/lib/phone-store";
import { uploadReceipt } from "@/lib/upload-receipt";

/** Returns whether it was sent. Throws when there is no connection. */
async function sendOne(id: string, folder: string): Promise<boolean> {
  // Read only now: another tab may have sent or changed it while we waited.
  const item = await getUnsent(id);
  if (!item) return false;

  if (item.photo && !item.uploadedUrl) {
    const { bytes, type } = item.photo;
    const file = new File([bytes], "receipt", { type });
    item.uploadedUrl = await uploadReceipt(file, folder);
    await putUnsent(item);
  }

  const result = await sendExpense(item.id, item.values, item.uploadedUrl);
  if (result?.error) {
    if (item.problem !== result.error) {
      await putUnsent({ ...item, problem: result.error });
    }
    return false;
  }
  await deleteUnsent(id);
  return true;
}

/** Sends the person's waiting expenses, and returns how many went. */
export async function sendUnsent(
  userId: string,
  folder: string,
): Promise<number> {
  let sent = 0;
  for (const { id } of await listUnsent(userId)) {
    const isSent = await navigator.locks.request(
      unsentLock(id),
      { ifAvailable: true },
      (lock) => (lock ? sendOne(id, folder) : false),
    );
    if (isSent) sent += 1;
  }
  return sent;
}
