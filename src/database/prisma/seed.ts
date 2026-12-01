/**
 * LibTrack synthetic seed data.
 *
 * Synthetic users, patrons, books/copies, loans, fines, payments, and notifications
 * will be added here as components are implemented. No real personal data is used.
 */
async function main(): Promise<void> {
  console.log('LibTrack seed placeholder: synthetic seed data will be populated with components.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    // Prisma client is imported inside seed once models are actively seeded.
  });
