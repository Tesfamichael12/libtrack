-- Database-level concurrency guards for multi-step workflows.
CREATE UNIQUE INDEX IF NOT EXISTS "reservations_active_book_patron_key"
  ON "reservations"("book_id", "patron_id")
  WHERE "status" IN ('PENDING', 'READY');

CREATE UNIQUE INDEX IF NOT EXISTS "fines_loan_id_key"
  ON "fines"("loan_id");

CREATE UNIQUE INDEX IF NOT EXISTS "payments_pending_fine_key"
  ON "payments"("fine_id")
  WHERE "status" = 'PENDING';
