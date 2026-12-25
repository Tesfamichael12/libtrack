import { EVENT_NAMES } from '@libtrack/contracts';

export interface NotificationTemplate {
  type: string;
  subject: string;
  body: string;
}

function formatDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return 'the scheduled date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });
}

export function buildNotificationTemplate(
  eventType: string,
  data: Record<string, unknown>,
): NotificationTemplate | null {
  const name = typeof data.patronName === 'string' && data.patronName ? data.patronName : 'Library member';

  switch (eventType) {
    case EVENT_NAMES.PATRON_REGISTERED:
      return {
        type: 'welcome',
        subject: 'Welcome to LibTrack',
        body: `Hello ${name}, your library membership ${
          typeof data.membershipNumber === 'string' ? data.membershipNumber : ''
        } is ready.`,
      };

    case EVENT_NAMES.LOAN_CREATED:
      return {
        type: 'loan.created',
        subject: 'Book borrowed — due date',
        body: `Hello ${name}, your loan for copy ${
          typeof data.copyBarcode === 'string' ? data.copyBarcode : data.copyId ?? ''
        } is due on ${formatDate(data.dueAt)}.`,
      };

    case EVENT_NAMES.LOAN_RETURNED: {
      const overdueDays = Number(data.overdueDays ?? 0);
      return {
        type: 'loan.returned',
        subject: overdueDays > 0 ? 'Book returned (overdue)' : 'Book returned',
        body:
          overdueDays > 0
            ? `Hello ${name}, your loan was returned ${overdueDays} day(s) late. A fine may be assessed.`
            : `Hello ${name}, thank you for returning your book on time.`,
      };
    }

    case EVENT_NAMES.LOAN_DUE_SOON:
      return {
        type: 'loan.due_soon',
        subject: 'Library book due soon',
        body: `Hello ${name}, your library loan is due on ${formatDate(data.dueAt)}.`,
      };

    case EVENT_NAMES.LOAN_OVERDUE:
      return {
        type: 'loan.overdue',
        subject: 'Library book overdue',
        body: `Hello ${name}, your library loan is overdue by ${Number(
          data.overdueDays ?? 0,
        )} day(s). Please return it as soon as possible.`,
      };

    case EVENT_NAMES.FINE_ASSESSED: {
      const amount = Number(data.amount ?? 0);
      return {
        type: 'fine.assessed',
        subject: 'Fine assessed',
        body: `Hello ${name}, a fine of ${amount.toFixed(2)} ETB was assessed: ${
          typeof data.reason === 'string' ? data.reason : 'overdue item'
        }.`,
      };
    }

    case EVENT_NAMES.FINE_PAID: {
      const amount = Number(data.amount ?? 0);
      return {
        type: 'fine.paid',
        subject: 'Payment received',
        body: `Hello ${name}, your payment of ${amount.toFixed(2)} ETB (reference ${
          typeof data.reference === 'string' ? data.reference : ''
        }) was received. Thank you.`,
      };
    }

    case EVENT_NAMES.RESERVATION_READY:
      return {
        type: 'reservation.ready',
        subject: 'Reservation ready for pickup',
        body: `Hello ${name}, your reserved book is ready for pickup until ${formatDate(
          data.expiresAt,
        )}.`,
      };

    default:
      return null;
  }
}
