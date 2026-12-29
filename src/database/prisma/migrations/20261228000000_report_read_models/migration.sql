-- Report-service owned read-model views.
-- These views are the only reporting boundary into operational domains:
-- report-service reads them with SELECT only and never mutates source tables.

CREATE OR REPLACE VIEW report_overview AS
SELECT
  (SELECT COUNT(*)::int FROM books) AS "totalBooks",
  (SELECT COUNT(*)::int FROM book_copies) AS "totalCopies",
  (SELECT COUNT(*)::int FROM book_copies WHERE status = 'AVAILABLE') AS "availableCopies",
  (SELECT COUNT(*)::int FROM book_copies WHERE status IN ('CHECKED_OUT', 'RESERVED')) AS "checkedOutCopies",
  (SELECT COUNT(*)::int FROM patrons) AS "totalPatrons",
  (SELECT COUNT(*)::int FROM patrons WHERE status = 'ACTIVE') AS "activePatrons",
  (SELECT COUNT(*)::int FROM patrons WHERE status = 'SUSPENDED') AS "suspendedPatrons",
  (SELECT COUNT(*)::int FROM loans WHERE status IN ('CHECKED_OUT', 'RENEWED', 'OVERDUE')) AS "activeLoans",
  (SELECT COUNT(*)::int FROM loans WHERE status IN ('CHECKED_OUT', 'RENEWED', 'OVERDUE') AND due_at < CURRENT_TIMESTAMP) AS "overdueLoans",
  (SELECT COUNT(*)::int FROM fines WHERE status = 'PENDING') AS "unpaidFines",
  COALESCE((SELECT SUM(amount) FROM fines WHERE status = 'PENDING'), 0)::float8 AS "unpaidFineAmount",
  COALESCE((SELECT SUM(amount) FROM payments WHERE status = 'SUCCESS'), 0)::float8 AS "collectedFineAmount";

CREATE OR REPLACE VIEW report_loans AS
SELECT
  l.id AS "loanId",
  l.status::text AS "status",
  l.patron_id AS "patronId",
  COALESCE(p.full_name, 'Unknown patron') AS "patronName",
  COALESCE(p.email, '') AS "patronEmail",
  l.copy_id AS "copyId",
  COALESCE(c.barcode, '') AS "barcode",
  COALESCE(b.title, 'Unknown book') AS "bookTitle",
  COALESCE(b.author, '') AS "bookAuthor",
  l.borrowed_at AS "borrowedAt",
  l.due_at AS "dueAt",
  l.returned_at AS "returnedAt",
  GREATEST(
    0,
    CEIL(
      EXTRACT(EPOCH FROM (COALESCE(l.returned_at, CURRENT_TIMESTAMP) - l.due_at)) / 86400.0
    )
  )::int AS "overdueDays"
FROM loans l
LEFT JOIN patrons p ON p.id = l.patron_id
LEFT JOIN book_copies c ON c.id = l.copy_id
LEFT JOIN books b ON b.id = c.book_id;

CREATE OR REPLACE VIEW report_fines AS
SELECT
  f.id AS "fineId",
  f.status::text AS "status",
  f.patron_id AS "patronId",
  COALESCE(p.full_name, 'Unknown patron') AS "patronName",
  COALESCE(p.email, '') AS "patronEmail",
  f.loan_id AS "loanId",
  f.amount::float8 AS "amount",
  f.reason AS "reason",
  f.assessed_at AS "assessedAt",
  f.paid_at AS "paidAt",
  (
    SELECT pay.reference
    FROM payments pay
    WHERE pay.fine_id = f.id AND pay.status = 'SUCCESS'
    ORDER BY pay.paid_at DESC NULLS LAST, pay.created_at DESC
    LIMIT 1
  ) AS "paymentReference"
FROM fines f
LEFT JOIN patrons p ON p.id = f.patron_id;
