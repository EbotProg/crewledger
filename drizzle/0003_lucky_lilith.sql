CREATE TABLE "charter_top_up" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"charter_id" uuid NOT NULL,
	"amount_minor" integer NOT NULL,
	"received_on" date NOT NULL,
	"note" text,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "charter_top_up_amount_positive" CHECK ("charter_top_up"."amount_minor" > 0)
);
--> statement-breakpoint
ALTER TABLE "charter_top_up" ADD CONSTRAINT "charter_top_up_charter_id_charter_id_fk" FOREIGN KEY ("charter_id") REFERENCES "public"."charter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charter_top_up" ADD CONSTRAINT "charter_top_up_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "charter_top_up_charter_id_idx" ON "charter_top_up" USING btree ("charter_id");