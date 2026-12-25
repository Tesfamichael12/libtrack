import { EVENT_NAMES } from '@libtrack/contracts';

describe('notification templates', () => {
  // Imported inside describe to keep template module isolated from Nest bootstrap.
  const load = async () => (await import('./notification.templates')).buildNotificationTemplate;

  it('builds templates for key LibTrack events', async () => {
    const build = await load();
    const dueAt = '2026-02-15T10:00:00.000Z';

    expect(build(EVENT_NAMES.PATRON_REGISTERED, { patronName: 'Test', membershipNumber: 'LT-1' }))
      .toMatchObject({ type: 'welcome', subject: 'Welcome to LibTrack' });
    expect(build(EVENT_NAMES.LOAN_CREATED, { patronName: 'Test', dueAt, copyBarcode: 'BC1' }))
      .toMatchObject({ type: 'loan.created' });
    expect(build(EVENT_NAMES.LOAN_RETURNED, { patronName: 'Test', overdueDays: 2 }))
      .toMatchObject({ type: 'loan.returned', subject: 'Book returned (overdue)' });
    expect(build(EVENT_NAMES.LOAN_DUE_SOON, { patronName: 'Test', dueAt }))
      .toMatchObject({ type: 'loan.due_soon' });
    expect(build(EVENT_NAMES.LOAN_OVERDUE, { patronName: 'Test', overdueDays: 3 }))
      .toMatchObject({ type: 'loan.overdue' });
    expect(build(EVENT_NAMES.FINE_ASSESSED, { patronName: 'Test', amount: 30, reason: 'Overdue' }))
      .toMatchObject({ type: 'fine.assessed', body: expect.stringContaining('30.00') });
    expect(build(EVENT_NAMES.FINE_PAID, { patronName: 'Test', amount: 30, reference: 'PAY-1' }))
      .toMatchObject({ type: 'fine.paid' });
    expect(build(EVENT_NAMES.RESERVATION_READY, { patronName: 'Test', expiresAt: dueAt }))
      .toMatchObject({ type: 'reservation.ready' });
    expect(build('unknown.event', {})).toBeNull();
  });
});
