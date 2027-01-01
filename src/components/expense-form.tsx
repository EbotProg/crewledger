"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { ArrowLeft, Camera } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { createExpense, updateExpense } from "@/app/app/expenses/actions";
import { ConversionLine } from "@/components/conversion-line";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_LABELS, NO_CHARTER } from "@/lib/expense-options";
import { putUnsent, type UnsentExpense } from "@/lib/phone-store";
import { prepareReceipt } from "@/lib/prepare-receipt";
import {
  ConnectionError,
  isReachable,
  uploadReceipt,
} from "@/lib/upload-receipt";
import {
  type ActionError,
  expenseSchema,
  type ExpenseValues,
} from "@/lib/validation";

/** A new expense, which can be saved on the phone when there is no internet. */
type NewProps = {
  newId: string;
  userId: string;
  /** Set when correcting one that is already waiting on the phone. */
  unsent?: UnsentExpense;
  /** Set when the app was opened without internet: do not try the server. */
  offlineRates?: Record<string, string>;
  homeHref: string;
  onKept: () => void;
  editing?: undefined;
};

/** An expense that is already on the server. */
type EditProps = {
  editing: { id: string; photo: string | null; values: ExpenseValues };
  unsent?: undefined;
  offlineRates?: undefined;
};

type ExpenseFormProps = {
  baseCurrency: string;
  currencies: string[];
  charters: { id: string; label: string }[];
  defaultCharterId: string;
  uploadFolder: string;
  locale: string;
} & (NewProps | EditProps);

/** `file` is missing for the photo an edited expense already has. */
type Photo = { file?: File; preview: string };

function firstPhoto({ editing, unsent }: ExpenseFormProps): Photo | undefined {
  if (editing?.photo) return { preview: editing.photo };
  if (!unsent?.photo) return undefined;
  const { bytes, type } = unsent.photo;
  const file = new File([bytes], "Receipt photo", { type });
  return { file, preview: URL.createObjectURL(file) };
}

export function ExpenseForm(props: ExpenseFormProps) {
  const {
    baseCurrency,
    currencies,
    charters,
    defaultCharterId,
    uploadFolder,
    locale,
    editing,
    unsent,
    offlineRates,
  } = props;
  const [photo, setPhoto] = useState(() => firstPhoto(props));
  const [photoError, setPhotoError] = useState<string>();
  const [canPreview, setCanPreview] = useState(true);
  // Starts when the photo is chosen, so it is usually done before saving.
  const currentUpload = useRef<{ file: File; url: Promise<string> }>(undefined);
  const savedValues = editing?.values ?? unsent?.values;

  const {
    clearErrors,
    control,
    formState,
    handleSubmit,
    register,
    setError,
    setValue,
  } = useForm<ExpenseValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: savedValues ?? {
      amount: "",
      currency: baseCurrency,
      spentOn: "",
      charterId: defaultCharterId,
      merchant: "",
      note: "",
      noReceiptReason: null,
    },
  });
  const [amount, currency, spentOn, noReceiptReason] = useWatch({
    control,
    name: ["amount", "currency", "spentOn", "noReceiptReason"],
  });
  const hasReceipt = noReceiptReason === null;
  const { errors, isSubmitting } = formState;

  // Today's date depends on the phone's clock, so set it after the page loads.
  const isNew = !savedValues;
  useEffect(() => {
    if (isNew) setValue("spentOn", format(new Date(), "yyyy-MM-dd"));
  }, [isNew, setValue]);

  useEffect(() => {
    return () => {
      if (photo?.file) URL.revokeObjectURL(photo.preview);
    };
  }, [photo]);

  function onPhotoChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Lets the same file be chosen again after an error.
    event.target.value = "";
    if (!file) return;
    setPhoto({ file, preview: URL.createObjectURL(file) });
    setCanPreview(true);
    setPhotoError(undefined);
    if (!offlineRates) startUpload(file).catch(() => undefined);
  }

  function startUpload(file: File) {
    const url = prepareReceipt(file).then((receipt) =>
      uploadReceipt(receipt, uploadFolder),
    );
    currentUpload.current = { file, url };
    url.catch((error: unknown) => {
      if (currentUpload.current?.url !== url) return;
      // Forget the failed upload so that saving tries again.
      currentUpload.current = undefined;
      // A new expense is then kept on the phone, which is no error.
      if (error instanceof ConnectionError && !editing) return;
      setPhotoError(
        error instanceof Error ? error.message : "Could not use this photo.",
      );
    });
    return url;
  }

  /** Saves the new expense on this phone, to be sent later. */
  async function keep(values: ExpenseValues, uploadedUrl?: string) {
    if (props.editing) return;
    const { newId, userId, onKept } = props;
    let receipt: File | undefined;
    if (hasReceipt && photo?.file) {
      try {
        receipt = await prepareReceipt(photo.file);
      } catch (error) {
        setPhotoError(
          error instanceof Error ? error.message : "Could not use this photo.",
        );
        return;
      }
    }
    try {
      await putUnsent({
        id: newId,
        userId,
        values,
        photo: receipt
          ? { bytes: await receipt.arrayBuffer(), type: receipt.type }
          : null,
        uploadedUrl,
        savedAt: Date.now(),
      });
    } catch (error) {
      console.error("Could not save on the phone", error);
      setError("root", {
        message:
          "No internet, and this phone could not save it. Keep the receipt and log it later.",
      });
      return;
    }
    // Asks the phone not to clear it when space runs low.
    void navigator.storage?.persist?.();
    onKept();
  }

  async function save(values: ExpenseValues) {
    if (hasReceipt && !photo) return;
    if (offlineRates) return keep(values);

    let newUrl: string | undefined;
    try {
      setPhotoError(undefined);
      if (hasReceipt && photo?.file) {
        newUrl = await (currentUpload.current?.file === photo.file
          ? currentUpload.current.url
          : startUpload(photo.file));
      }
    } catch (error) {
      if (error instanceof ConnectionError) return keep(values);
      return; // startUpload shows the message.
    }

    try {
      const result: ActionError | undefined = props.editing
        ? await updateExpense(props.editing.id, values, newUrl)
        : await createExpense(props.newId, values, newUrl);
      if (result?.error) setError("root", { message: result.error });
    } catch (error) {
      // Saving ends with a redirect, which arrives here as well.
      unstable_rethrow(error);
      if (!props.editing && !(await isReachable())) return keep(values, newUrl);
      console.error("Could not save the expense", error);
      setError("root", {
        message: "Could not save. Check your connection and try again.",
      });
    }
  }

  // Without internet the back link only changes the #, which Link would hide.
  const BackLink = offlineRates ? "a" : Link;

  return (
    <div className="flex flex-1 flex-col bg-sand">
      <form
        method="post"
        noValidate
        onSubmit={(event) => {
          if (hasReceipt && !photo)
            setPhotoError("Add a photo of the receipt.");
          void handleSubmit(save)(event);
        }}
        className="mx-auto flex w-full max-w-md flex-1 flex-col bg-background shadow-soft"
      >
        <header className="sticky top-0 z-10 grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center bg-primary px-2 py-2 text-primary-foreground">
          <BackLink
            href={
              props.editing
                ? `/app/expenses/${props.editing.id}`
                : props.homeHref
            }
            aria-label="Back"
            className="flex size-11 items-center justify-center rounded-full hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="size-5" />
          </BackLink>
          <h1 className="truncate text-center text-base font-semibold">
            {savedValues ? "Edit expense" : "Log expense"}
          </h1>
        </header>

        <div className="flex-1 space-y-6 px-4 py-5">
          {hasReceipt ? (
            <div className="space-y-2">
              <input
                id="receipt"
                type="file"
                accept="image/*"
                capture="environment"
                className="peer sr-only"
                onChange={onPhotoChosen}
              />
              <label
                htmlFor="receipt"
                className="relative flex h-52 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed border-input bg-sand text-center peer-focus-visible:ring-3 peer-focus-visible:ring-ring"
              >
                {photo ? (
                  <>
                    {canPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo.preview}
                        alt="Receipt preview"
                        className="size-full object-cover"
                        onError={() => setCanPreview(false)}
                      />
                    ) : (
                      <span className="max-w-full truncate px-4 pb-8 text-sm">
                        {photo.file?.name ?? "Receipt photo saved"}
                      </span>
                    )}
                    <span className="absolute bottom-3 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
                      Retake photo
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex size-14 items-center justify-center rounded-full bg-teal text-teal-foreground">
                      <Camera className="size-6" aria-hidden="true" />
                    </span>
                    <span className="text-base font-semibold">
                      Take photo of receipt
                    </span>
                  </>
                )}
              </label>
              <label className="flex h-11 cursor-pointer items-center justify-center rounded-lg text-sm text-muted-foreground underline underline-offset-4 focus-within:ring-3 focus-within:ring-ring">
                or choose one from your phone
                <input
                  id="receipt-library"
                  type="file"
                  accept="image/*,.heic"
                  className="sr-only"
                  onChange={onPhotoChosen}
                />
              </label>
              <FieldError>{photoError}</FieldError>
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full text-muted-foreground"
                onClick={() => {
                  setPhotoError(undefined);
                  setValue("noReceiptReason", "");
                }}
              >
                I don&apos;t have a receipt
              </Button>
            </div>
          ) : (
            <Field data-invalid={!!errors.noReceiptReason}>
              <FieldLabel htmlFor="noReceiptReason">
                Why is there no receipt?
              </FieldLabel>
              <Textarea
                {...register("noReceiptReason")}
                id="noReceiptReason"
                rows={3}
                placeholder="e.g. Cash tip, or the receipt was lost"
                aria-invalid={!!errors.noReceiptReason}
                className="text-base"
              />
              <FieldError errors={[errors.noReceiptReason]} />
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => {
                  clearErrors("noReceiptReason");
                  setValue("noReceiptReason", null);
                }}
              >
                <Camera aria-hidden="true" />
                Add a photo instead
              </Button>
            </Field>
          )}

          <Field data-invalid={!!errors.amount}>
            <FieldLabel htmlFor="amount">Amount</FieldLabel>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <Input
                {...register("amount")}
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                aria-invalid={!!errors.amount}
                className="h-16 text-3xl font-bold tracking-tight tabular-nums placeholder:text-muted-foreground/40 md:text-3xl"
              />
              <Controller
                control={control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      ref={field.ref}
                      aria-label="Currency"
                      className="w-24 text-base font-semibold data-[size=default]:h-16"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <ConversionLine
              amount={amount}
              currency={currency}
              baseCurrency={baseCurrency}
              date={spentOn}
              locale={locale}
              offlineRates={offlineRates}
            />
            <FieldError errors={[errors.amount ?? errors.currency]} />
          </Field>

          <Field data-invalid={!!errors.spentOn}>
            <FieldLabel htmlFor="spentOn">Date</FieldLabel>
            <Input
              {...register("spentOn")}
              id="spentOn"
              type="date"
              aria-invalid={!!errors.spentOn}
              className="h-12 text-base"
            />
            <FieldError errors={[errors.spentOn]} />
          </Field>

          <Controller
            control={control}
            name="category"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="category">Category</FieldLabel>
                <Select
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger
                    id="category"
                    ref={field.ref}
                    aria-invalid={fieldState.invalid}
                    className="w-full text-base data-[size=default]:h-12"
                  >
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            control={control}
            name="charterId"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="charterId">Charter</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="charterId"
                    ref={field.ref}
                    aria-invalid={fieldState.invalid}
                    className="w-full text-base data-[size=default]:h-12"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {charters.map(({ id, label }) => (
                      <SelectItem key={id} value={id}>
                        {label}
                      </SelectItem>
                    ))}
                    <SelectItem value={NO_CHARTER}>
                      No charter (running cost)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Field data-invalid={!!errors.merchant}>
            <FieldLabel htmlFor="merchant">Merchant</FieldLabel>
            <Input
              {...register("merchant")}
              id="merchant"
              placeholder="e.g. Marché Forville"
              aria-invalid={!!errors.merchant}
              className="h-12 text-base"
            />
            <FieldError errors={[errors.merchant]} />
          </Field>

          <Field data-invalid={!!errors.note}>
            <FieldLabel htmlFor="note">Note</FieldLabel>
            <Textarea
              {...register("note")}
              id="note"
              rows={3}
              placeholder="Anything the captain should know"
              aria-invalid={!!errors.note}
              className="text-base"
            />
            <FieldError errors={[errors.note]} />
          </Field>
        </div>

        <div className="sticky bottom-0 space-y-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <FieldError errors={[errors.root]} />
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-14 w-full bg-teal text-base font-semibold text-teal-foreground hover:bg-teal/90"
          >
            {isSubmitting
              ? "Saving…"
              : editing
                ? "Save changes"
                : "Save expense"}
          </Button>
        </div>
      </form>
    </div>
  );
}
