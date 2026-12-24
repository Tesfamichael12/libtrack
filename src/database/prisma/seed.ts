import { PrismaClient } from '@prisma/client';
import { hashPassword } from 'better-auth/crypto';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'LibTrack@2026';
const DAY_MS = 24 * 60 * 60 * 1000;

const IDS = {
  adminUser: '00000000-0000-4000-8000-000000000001',
  librarianUser: '00000000-0000-4000-8000-000000000002',
  patronUser: '00000000-0000-4000-8000-000000000003',
  patronUser2: '00000000-0000-4000-8000-000000000004',
  adminAccount: '00000000-0000-4000-8000-000000000101',
  librarianAccount: '00000000-0000-4000-8000-000000000102',
  patronAccount: '00000000-0000-4000-8000-000000000103',
  patronAccount2: '00000000-0000-4000-8000-000000000104',
  patron1: '00000000-0000-4000-8000-000000000011',
  patron2: '00000000-0000-4000-8000-000000000012',
  book1: '00000000-0000-4000-8000-000000000021',
  book2: '00000000-0000-4000-8000-000000000022',
  book3: '00000000-0000-4000-8000-000000000023',
  book4: '00000000-0000-4000-8000-000000000024',
  copy1: '00000000-0000-4000-8000-000000000031',
  copy2: '00000000-0000-4000-8000-000000000032',
  copy3: '00000000-0000-4000-8000-000000000033',
  copy4: '00000000-0000-4000-8000-000000000034',
  copy5: '00000000-0000-4000-8000-000000000035',
  copy6: '00000000-0000-4000-8000-000000000036',
  copy7: '00000000-0000-4000-8000-000000000037',
  loan1: '00000000-0000-4000-8000-000000000041',
  loan2: '00000000-0000-4000-8000-000000000042',
  loan3: '00000000-0000-4000-8000-000000000043',
  reservation1: '00000000-0000-4000-8000-000000000051',
  fine1: '00000000-0000-4000-8000-000000000061',
  fine2: '00000000-0000-4000-8000-000000000062',
  payment1: '00000000-0000-4000-8000-000000000071',
  notification1: '00000000-0000-4000-8000-000000000081',
  notification2: '00000000-0000-4000-8000-000000000082',
  notification3: '00000000-0000-4000-8000-000000000083',
} as const;

function daysFrom(base: Date, days: number): Date {
  return new Date(base.getTime() + days * DAY_MS);
}

async function hashForSeed(): Promise<string> {
  return hashPassword(DEMO_PASSWORD);
}

async function seedUsers(now: Date): Promise<void> {
  const users = [
    {
      id: IDS.adminUser,
      name: 'Addis Admin',
      email: 'admin@libtrack.test',
      role: 'ADMIN' as const,
    },
    {
      id: IDS.librarianUser,
      name: 'Liya Librarian',
      email: 'librarian@libtrack.test',
      role: 'LIBRARIAN' as const,
    },
    {
      id: IDS.patronUser,
      name: 'Selamawit Bekele',
      email: 'patron@libtrack.test',
      role: 'PATRON' as const,
    },
    {
      id: IDS.patronUser2,
      name: 'Abebe Kebede',
      email: 'abebe@libtrack.test',
      role: 'PATRON' as const,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: true,
        isActive: true,
      },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: true,
        isActive: true,
        createdAt: now,
      },
    });
  }

  const credentialAccounts = [
    { id: IDS.adminAccount, userId: IDS.adminUser },
    { id: IDS.librarianAccount, userId: IDS.librarianUser },
    { id: IDS.patronAccount, userId: IDS.patronUser },
    { id: IDS.patronAccount2, userId: IDS.patronUser2 },
  ];

  const passwordHash = await hashForSeed();
  for (const account of credentialAccounts) {
    const existing = await prisma.account.findFirst({
      where: { userId: account.userId, providerId: 'credential' },
    });
    if (existing) {
      await prisma.account.update({
        where: { id: existing.id },
        data: { accountId: account.userId, password: passwordHash },
      });
    } else {
      await prisma.account.create({
        data: {
          id: account.id,
          accountId: account.userId,
          providerId: 'credential',
          userId: account.userId,
          password: passwordHash,
          createdAt: now,
        },
      });
    }
  }
}

async function seedPatrons(now: Date): Promise<void> {
  await prisma.patron.upsert({
    where: { id: IDS.patron1 },
    update: {
      fullName: 'Selamawit Bekele',
      email: 'patron@libtrack.test',
      phone: '+251900000001',
      status: 'ACTIVE',
      expiresAt: daysFrom(now, 180),
    },
    create: {
      id: IDS.patron1,
      userId: IDS.patronUser,
      membershipNumber: 'LT-2026-0001',
      fullName: 'Selamawit Bekele',
      email: 'patron@libtrack.test',
      phone: '+251900000001',
      status: 'ACTIVE',
      joinedAt: daysFrom(now, -180),
      expiresAt: daysFrom(now, 180),
      createdAt: daysFrom(now, -180),
    },
  });

  await prisma.patron.upsert({
    where: { id: IDS.patron2 },
    update: {
      fullName: 'Abebe Kebede',
      email: 'abebe@libtrack.test',
      phone: '+251900000002',
      status: 'ACTIVE',
      expiresAt: daysFrom(now, 365),
    },
    create: {
      id: IDS.patron2,
      userId: IDS.patronUser2,
      membershipNumber: 'LT-2026-0002',
      fullName: 'Abebe Kebede',
      email: 'abebe@libtrack.test',
      phone: '+251900000002',
      status: 'ACTIVE',
      joinedAt: daysFrom(now, -90),
      expiresAt: daysFrom(now, 365),
      createdAt: daysFrom(now, -90),
    },
  });
}

async function seedCatalog(now: Date): Promise<void> {
  const books = [
    {
      id: IDS.book1,
      isbn: '978-999999-0001-1',
      title: 'Introduction to Algorithms',
      author: 'Thomas H. Cormen',
      publisher: 'MIT Press',
      category: 'Computer Science',
      description: 'Synthetic catalog record for algorithms and data structures.',
    },
    {
      id: IDS.book2,
      isbn: '978-999999-0002-8',
      title: 'Distributed Systems',
      author: 'Maarten van Steen',
      publisher: 'Campus Press',
      category: 'Computer Science',
      description: 'Synthetic catalog record for distributed systems concepts.',
    },
    {
      id: IDS.book3,
      isbn: '978-999999-0003-5',
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt',
      publisher: 'Addison-Wesley',
      category: 'Software Engineering',
      description: 'Synthetic catalog record for software craftsmanship.',
    },
    {
      id: IDS.book4,
      isbn: '978-999999-0004-2',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      publisher: 'Prentice Hall',
      category: 'Software Engineering',
      description: 'Synthetic catalog record for maintainable code practices.',
    },
  ];

  for (const book of books) {
    const { id, ...bookData } = book;
    await prisma.book.upsert({
      where: { id },
      update: bookData,
      create: { id, ...bookData, createdAt: now },
    });
  }

  const copies = [
    { id: IDS.copy1, bookId: IDS.book1, barcode: 'LT-C-DEMO001', shelfCode: 'A-01', status: 'AVAILABLE' as const },
    { id: IDS.copy2, bookId: IDS.book1, barcode: 'LT-C-DEMO002', shelfCode: 'A-01', status: 'CHECKED_OUT' as const },
    { id: IDS.copy3, bookId: IDS.book1, barcode: 'LT-C-DEMO003', shelfCode: 'A-02', status: 'AVAILABLE' as const },
    { id: IDS.copy4, bookId: IDS.book2, barcode: 'LT-C-DEMO004', shelfCode: 'B-01', status: 'AVAILABLE' as const },
    { id: IDS.copy5, bookId: IDS.book2, barcode: 'LT-C-DEMO005', shelfCode: 'B-01', status: 'CHECKED_OUT' as const },
    { id: IDS.copy6, bookId: IDS.book3, barcode: 'LT-C-DEMO006', shelfCode: 'C-01', status: 'AVAILABLE' as const },
    { id: IDS.copy7, bookId: IDS.book4, barcode: 'LT-C-DEMO007', shelfCode: 'C-02', status: 'AVAILABLE' as const },
  ];

  for (const copy of copies) {
    const { id, ...copyData } = copy;
    await prisma.bookCopy.upsert({
      where: { id },
      update: copyData,
      create: { id, ...copyData, condition: 'Good', createdAt: now },
    });
  }
}

async function seedCirculation(now: Date): Promise<void> {
  await prisma.loan.upsert({
    where: { id: IDS.loan1 },
    update: {
      copyId: IDS.copy2,
      patronId: IDS.patron1,
      borrowedAt: daysFrom(now, -20),
      dueAt: daysFrom(now, -6),
      returnedAt: null,
      renewalCount: 0,
      status: 'CHECKED_OUT',
    },
    create: {
      id: IDS.loan1,
      copyId: IDS.copy2,
      patronId: IDS.patron1,
      borrowedAt: daysFrom(now, -20),
      dueAt: daysFrom(now, -6),
      returnedAt: null,
      renewalCount: 0,
      status: 'CHECKED_OUT',
      createdAt: daysFrom(now, -20),
    },
  });

  await prisma.loan.upsert({
    where: { id: IDS.loan2 },
    update: {
      copyId: IDS.copy5,
      patronId: IDS.patron2,
      borrowedAt: daysFrom(now, -3),
      dueAt: daysFrom(now, 11),
      returnedAt: null,
      renewalCount: 0,
      status: 'CHECKED_OUT',
    },
    create: {
      id: IDS.loan2,
      copyId: IDS.copy5,
      patronId: IDS.patron2,
      borrowedAt: daysFrom(now, -3),
      dueAt: daysFrom(now, 11),
      returnedAt: null,
      renewalCount: 0,
      status: 'CHECKED_OUT',
      createdAt: daysFrom(now, -3),
    },
  });

  await prisma.loan.upsert({
    where: { id: IDS.loan3 },
    update: {
      copyId: IDS.copy4,
      patronId: IDS.patron2,
      borrowedAt: daysFrom(now, -40),
      dueAt: daysFrom(now, -26),
      returnedAt: daysFrom(now, -24),
      renewalCount: 0,
      status: 'RETURNED',
    },
    create: {
      id: IDS.loan3,
      copyId: IDS.copy4,
      patronId: IDS.patron2,
      borrowedAt: daysFrom(now, -40),
      dueAt: daysFrom(now, -26),
      returnedAt: daysFrom(now, -24),
      renewalCount: 0,
      status: 'RETURNED',
      createdAt: daysFrom(now, -40),
    },
  });

  await prisma.reservation.upsert({
    where: { id: IDS.reservation1 },
    update: {
      bookId: IDS.book3,
      patronId: IDS.patron2,
      status: 'PENDING',
      expiresAt: null,
      queuePosition: 1,
    },
    create: {
      id: IDS.reservation1,
      bookId: IDS.book3,
      patronId: IDS.patron2,
      status: 'PENDING',
      reservedAt: daysFrom(now, -1),
      expiresAt: null,
      queuePosition: 1,
      createdAt: daysFrom(now, -1),
    },
  });
}

async function seedFinesAndNotifications(now: Date): Promise<void> {
  await prisma.fine.upsert({
    where: { id: IDS.fine1 },
    update: {
      loanId: IDS.loan1,
      patronId: IDS.patron1,
      amount: 60,
      reason: 'Overdue fine (6 day(s))',
      status: 'PENDING',
      paidAt: null,
    },
    create: {
      id: IDS.fine1,
      loanId: IDS.loan1,
      patronId: IDS.patron1,
      amount: 60,
      reason: 'Overdue fine (6 day(s))',
      status: 'PENDING',
      assessedAt: daysFrom(now, -1),
      createdAt: daysFrom(now, -1),
    },
  });

  await prisma.fine.upsert({
    where: { id: IDS.fine2 },
    update: {
      loanId: IDS.loan3,
      patronId: IDS.patron2,
      amount: 20,
      reason: 'Overdue fine (2 day(s))',
      status: 'PAID',
      paidAt: daysFrom(now, -23),
    },
    create: {
      id: IDS.fine2,
      loanId: IDS.loan3,
      patronId: IDS.patron2,
      amount: 20,
      reason: 'Overdue fine (2 day(s))',
      status: 'PAID',
      assessedAt: daysFrom(now, -24),
      paidAt: daysFrom(now, -23),
      createdAt: daysFrom(now, -24),
    },
  });

  await prisma.payment.upsert({
    where: { reference: 'PAY-DEMO-PAID-001' },
    update: {
      fineId: IDS.fine2,
      amount: 20,
      provider: 'mock',
      status: 'SUCCESS',
      paidAt: daysFrom(now, -23),
    },
    create: {
      id: IDS.payment1,
      fineId: IDS.fine2,
      amount: 20,
      provider: 'mock',
      reference: 'PAY-DEMO-PAID-001',
      status: 'SUCCESS',
      paidAt: daysFrom(now, -23),
      createdAt: daysFrom(now, -23),
    },
  });

  const notifications = [
    {
      id: IDS.notification1,
      userId: IDS.patronUser,
      patronId: IDS.patron1,
      type: 'loan.overdue',
      subject: 'Library book overdue',
      body: 'Hello Selamawit Bekele, your loan for copy LT-C-DEMO002 is overdue by 6 day(s). Please return it as soon as possible.',
      status: 'SENT' as const,
      sentAt: daysFrom(now, -1),
      readAt: null,
    },
    {
      id: IDS.notification2,
      userId: IDS.patronUser2,
      patronId: IDS.patron2,
      type: 'fine.paid',
      subject: 'Payment received',
      body: 'Hello Abebe Kebede, your payment of 20.00 ETB (reference PAY-DEMO-PAID-001) was received. Thank you.',
      status: 'READ' as const,
      sentAt: daysFrom(now, -23),
      readAt: daysFrom(now, -22),
    },
    {
      id: IDS.notification3,
      userId: IDS.patronUser,
      patronId: IDS.patron1,
      type: 'welcome',
      subject: 'Welcome to LibTrack',
      body: 'Hello Selamawit Bekele, your library membership LT-2026-0001 is ready.',
      status: 'READ' as const,
      sentAt: daysFrom(now, -180),
      readAt: daysFrom(now, -179),
    },
  ];

  for (const n of notifications) {
    await prisma.notification.upsert({
      where: { id: n.id },
      update: {
        userId: n.userId,
        patronId: n.patronId,
        type: n.type,
        channel: 'IN_APP',
        subject: n.subject,
        body: n.body,
        status: n.status,
        sentAt: n.sentAt,
        readAt: n.readAt,
      },
      create: {
        ...n,
        channel: 'IN_APP',
        createdAt: n.sentAt,
      },
    });
  }
}

async function main(): Promise<void> {
  const now = new Date();
  await seedUsers(now);
  await seedPatrons(now);
  await seedCatalog(now);
  await seedCirculation(now);
  await seedFinesAndNotifications(now);

  console.log('LibTrack synthetic seed complete.');
  console.log('Demo accounts (password: LibTrack@2026):');
  console.log('  ADMIN:     admin@libtrack.test');
  console.log('  LIBRARIAN: librarian@libtrack.test');
  console.log('  PATRON:    patron@libtrack.test (has overdue loan + pending fine)');
  console.log('  PATRON:    abebe@libtrack.test (eligible demo patron)');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
