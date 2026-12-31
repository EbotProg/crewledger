ALTER TABLE "expense" ALTER COLUMN "receipt_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "expense" ADD COLUMN "no_receipt_reason" text;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_receipt_or_reason" CHECK (("expense"."receipt_url" is null) <> ("expense"."no_receipt_reason" is null));