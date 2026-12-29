ALTER TABLE "todo" ADD COLUMN "due" date;--> statement-breakpoint
CREATE INDEX "todo_due_idx" ON "todo" USING btree ("user_id","due") WHERE not done and due is not null;