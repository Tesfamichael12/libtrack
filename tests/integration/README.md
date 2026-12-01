# Integration Tests

Cross-component integration and contract tests live here, e.g.:

- `loan-to-notification.integration.spec.ts` — borrow event → notification record
- `fine-payment.integration.spec.ts` — overdue fine → mock payment → `fine.paid`
- `contract-validation.spec.ts` — OpenAPI/AsyncAPI validation

These tests will be added as components are implemented.
