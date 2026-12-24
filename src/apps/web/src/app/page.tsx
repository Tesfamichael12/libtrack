import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  CreditCard,
  User,
} from 'lucide-react';

const checkItems = [
  'ISBN & barcode indexing per physical copy',
  'Instant shelf location & condition status',
];

export default function HomePage() {
  return (
    <div className="min-h-dvh w-full bg-reading-paper font-body text-body text-library-ink antialiased selection:bg-parchment-amber selection:text-library-ink">
      <header className="sticky top-0 z-30 w-full border-b border-quiet-border bg-warm-surface">
        <nav
          aria-label="Primary Navigation"
          className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3"
        >
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-pine-night text-warm-surface transition-colors duration-150 group-hover:bg-pine-soft">
              <BookOpen className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span className="font-section-title text-section-title text-pine-night">LibTrack</span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <Link
              href="/catalog"
              className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink active:translate-y-px"
            >
              Catalog
            </Link>
            <Link
              href="/circulation"
              className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink active:translate-y-px"
            >
              Circulation
            </Link>
            <Link
              href="/reports"
              className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink active:translate-y-px"
            >
              Reports
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-burnt-sienna px-4 py-2 font-body text-body font-medium text-warm-surface transition-colors duration-150 hover:bg-sienna-deep active:translate-y-px"
            >
              Sign in
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1440px]">
        <section className="mx-auto w-full max-w-7xl px-6 pb-20 pt-16 lg:pb-28 lg:pt-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col items-start lg:col-span-7">
              <div className="mb-6 inline-flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-burnt-sienna" />
                <span className="font-label-mono text-label-mono text-quiet-ink">
                  GROUP 8 · CAMPUS LIBRARY
                </span>
              </div>
              <h1 className="mb-6 font-display-xl text-[clamp(3.25rem,7vw,6.25rem)] font-extrabold leading-[1.03] tracking-[-0.04em] text-library-ink">
                <span className="whitespace-nowrap">Read beyond</span>
                <br />
                the shelf
                <span className="ml-1.5 inline-block h-3.5 w-3.5 rounded-sm bg-burnt-sienna align-baseline" />
              </h1>
              <p className="mb-10 max-w-xl font-body-lg text-body-lg text-quiet-ink">
                Every loan, hold, fine, and due date in one calm place — for patrons, librarians,
                and administrators.
              </p>
              <div className="flex flex-wrap items-center gap-6">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-burnt-sienna px-6 py-3 font-body text-body font-medium text-warm-surface transition-all duration-150 hover:bg-sienna-deep active:translate-y-px"
                >
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
                <Link
                  href="/register"
                  className="border-b border-quiet-border pb-0.5 font-body text-body text-quiet-ink transition-colors duration-150 hover:border-library-ink hover:text-library-ink"
                >
                  Create account
                </Link>
              </div>
            </div>

            <div className="relative lg:col-span-5">
              <div className="relative pl-4 pt-4">
                <div className="absolute bottom-4 left-0 right-4 top-0 hidden rounded-xl border border-quiet-border bg-surface-container sm:block" />
                <div className="absolute bottom-2 left-2 right-2 top-2 hidden rounded-xl border border-quiet-border bg-surface-container-low sm:block" />
                <div className="relative rounded-xl border border-quiet-border bg-warm-surface p-6">
                  <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
                    <span className="font-label-mono text-label-mono text-quiet-ink">
                      FOLIO · CIRCULATION DESK
                    </span>
                    <span className="font-label-mono text-label-mono text-pine-night">SHELF A-01</span>
                  </div>

                  <div aria-hidden="true" className="mb-6 grid grid-cols-12 gap-1.5">
                    <div className="col-span-2 flex h-14 flex-col justify-end rounded bg-pine-night p-1.5">
                      <span className="h-0.5 w-full bg-warm-surface/30" />
                    </div>
                    <div className="col-span-1 h-14 rounded border border-quiet-border bg-sage-wash" />
                    <div className="col-span-2 flex h-14 flex-col justify-between rounded bg-burnt-sienna p-1.5">
                      <span className="h-0.5 w-full bg-warm-surface/40" />
                      <span className="h-0.5 w-2/3 bg-warm-surface/40" />
                    </div>
                    <div className="col-span-3 flex h-14 flex-col justify-end rounded bg-pine-soft p-1.5">
                      <span className="h-0.5 w-full bg-warm-surface/30" />
                    </div>
                    <div className="col-span-1 h-14 rounded border border-quiet-border bg-parchment-amber" />
                    <div className="col-span-2 flex h-14 flex-col justify-between rounded bg-pine-night p-1.5">
                      <span className="h-0.5 w-full bg-warm-surface/30" />
                      <span className="h-0.5 w-1/2 bg-warm-surface/30" />
                    </div>
                    <div className="col-span-1 h-14 rounded border border-quiet-border bg-sage-wash" />
                  </div>

                  <div className="rounded-xl border border-quiet-border bg-surface-container-low p-5">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <span className="mb-1 block font-label-mono text-label-mono text-quiet-ink">
                          LT-C-DEMO002
                        </span>
                        <h2 className="font-section-title text-section-title text-library-ink">
                          Introduction to Algorithms
                        </h2>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-parchment-amber px-2.5 py-1 font-label-mono text-label-mono text-warning-ochre">
                        <span className="h-1.5 w-1.5 rounded-full bg-warning-ochre" />
                        CHECKED_OUT
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-quiet-border pt-3">
                      <div className="flex items-center gap-2 text-quiet-ink">
                        <Clock className="h-4 w-4 text-burnt-sienna" strokeWidth={2} />
                        <span className="font-body text-body">Due 6 days ago</span>
                      </div>
                      <span className="rounded border border-burnt-sienna/40 bg-rose-paper px-2 py-0.5 font-label-mono text-label-mono text-burnt-sienna">
                        OVERDUE
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-quiet-border pt-3 text-quiet-ink">
                    <span className="font-label-mono text-label-mono">PATRON · LT-2026-0001</span>
                    <span className="font-label-mono text-label-mono">RENEWALS: 0 / 2</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-7xl px-6">
          <div className="border-t border-quiet-border" />
        </div>

        <section className="mx-auto w-full max-w-7xl space-y-24 px-6 py-20" id="catalog">
          {/* 01 · Inventory */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="mb-3 block font-label-mono text-label-mono text-burnt-sienna">
                01 · INVENTORY
              </span>
              <h2 className="mb-4 font-page-title text-page-title text-library-ink">
                Catalog &amp; copies
              </h2>
              <p className="mb-6 font-body-lg text-body-lg text-quiet-ink">
                Track every title, edition, and physical copy across campus branches. Barcodes,
                shelf codes, and copy-level availability stay synchronized in real time.
              </p>
              <ul className="space-y-2.5 border-t border-quiet-border pt-5">
                {checkItems.map((item) => (
                  <li key={item} className="flex items-center gap-3 font-body text-body text-library-ink">
                    <Check className="h-4 w-4 shrink-0 text-success-pine" strokeWidth={2} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-quiet-border bg-warm-surface">
                <div className="flex items-center justify-between border-b border-quiet-border bg-surface-container-low px-5 py-3.5">
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    COPY LEDGER · QA76.6
                  </span>
                  <span className="font-label-mono text-label-mono text-success-pine">
                    3 COPIES INDEXED
                  </span>
                </div>
                <div className="divide-y divide-quiet-border">
                  {[
                    { barcode: 'LT-C-DEMO001', shelf: 'SHELF A-01', status: 'AVAILABLE' },
                    { barcode: 'LT-C-DEMO002', shelf: 'SHELF A-01', status: 'CHECKED_OUT' },
                    { barcode: 'LT-C-DEMO003', shelf: 'SHELF A-02', status: 'AVAILABLE' },
                  ].map((copy) => {
                    const available = copy.status === 'AVAILABLE';
                    return (
                      <div key={copy.barcode} className="flex items-center justify-between gap-4 px-5 py-4">
                        <div>
                          <p className="font-body text-body font-medium text-library-ink">
                            {copy.barcode}
                          </p>
                          <p className="font-label-mono text-label-mono text-quiet-ink">
                            {copy.shelf}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label-mono text-label-mono ${
                            available
                              ? 'bg-sage-wash text-success-pine'
                              : 'bg-parchment-amber text-warning-ochre'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              available ? 'bg-success-pine' : 'bg-warning-ochre'
                            }`}
                          />
                          {copy.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 02 · Patrons */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12" id="circulation">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <div className="rounded-xl border border-quiet-border bg-warm-surface p-6">
                <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-quiet-border bg-pine-mist text-pine-night">
                      <User className="h-4 w-4" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="font-body text-body font-medium text-library-ink">
                        Selamawit Bekele
                      </p>
                      <p className="font-label-mono text-label-mono text-quiet-ink">
                        PATRON · LT-2026-0001
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-wash px-2.5 py-1 font-label-mono text-label-mono text-success-pine">
                    <span className="h-1.5 w-1.5 rounded-full bg-success-pine" />
                    ACTIVE
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-lg border border-quiet-border bg-surface-container-low p-3.5">
                    <span className="mb-1 block font-label-mono text-label-mono text-quiet-ink">
                      BORROWED
                    </span>
                    <span className="font-section-title text-section-title text-library-ink">1 / 3</span>
                  </div>
                  <div className="rounded-lg border border-quiet-border bg-surface-container-low p-3.5">
                    <span className="mb-1 block font-label-mono text-label-mono text-quiet-ink">
                      HOLDS
                    </span>
                    <span className="font-section-title text-section-title text-library-ink">0</span>
                  </div>
                  <div className="rounded-lg border border-quiet-border bg-surface-container-low p-3.5">
                    <span className="mb-1 block font-label-mono text-label-mono text-quiet-ink">
                      BALANCE
                    </span>
                    <span className="font-section-title text-section-title text-burnt-sienna">60.00 ETB</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-5">
              <span className="mb-3 block font-label-mono text-label-mono text-burnt-sienna">
                02 · PATRONS
              </span>
              <h2 className="mb-4 font-page-title text-page-title text-library-ink">
                Patron membership
              </h2>
              <p className="mb-6 font-body-lg text-body-lg text-quiet-ink">
                Clear borrowing privileges, active loan counts, and hold queues in a single patron
                dossier. Standing is evaluated automatically against campus lending rules.
              </p>
              <ul className="space-y-2.5 border-t border-quiet-border pt-5">
                {[
                  'Role-based limits for students & faculty',
                  'Self-service account standing & history',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 font-body text-body text-library-ink">
                    <Check className="h-4 w-4 shrink-0 text-success-pine" strokeWidth={2} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 03 · Desk */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="mb-3 block font-label-mono text-label-mono text-burnt-sienna">
                03 · DESK
              </span>
              <h2 className="mb-4 font-page-title text-page-title text-library-ink">
                Circulation &amp; holds
              </h2>
              <p className="mb-6 font-body-lg text-body-lg text-quiet-ink">
                Checkouts, returns, renewals, and hold-shelf pickups happen with zero friction.
                Librarians process a copy barcode and confirm in one step.
              </p>
              <ul className="space-y-2.5 border-t border-quiet-border pt-5">
                {[
                  'FIFO hold queue with automatic pickup windows',
                  '14-day default loan period with renewal guards',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 font-body text-body text-library-ink">
                    <Check className="h-4 w-4 shrink-0 text-success-pine" strokeWidth={2} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-quiet-border bg-warm-surface p-6">
                <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    DESK QUEUE · SEEDED ACTIVITY
                  </span>
                  <span className="font-label-mono text-label-mono text-pine-night">2 RECORDS</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4 rounded-lg border border-quiet-border bg-surface-container-low p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-paper text-danger-oxblood">
                        <Clock className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <div>
                        <p className="font-body text-body font-medium text-library-ink">
                          Overdue loan · Introduction to Algorithms
                        </p>
                        <p className="font-label-mono text-label-mono text-quiet-ink">
                          LT-C-DEMO002 → SELAMAWIT BEKELE
                        </p>
                      </div>
                    </div>
                    <span className="font-label-mono text-label-mono text-danger-oxblood">OVERDUE</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-lg border border-quiet-border bg-surface-container-low p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-quiet-border bg-parchment-amber text-warning-ochre">
                        <BookOpen className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <div>
                        <p className="font-body text-body font-medium text-library-ink">
                          Hold request · The Pragmatic Programmer
                        </p>
                        <p className="font-label-mono text-label-mono text-quiet-ink">
                          ABEBE KEBEDE · QUEUE POSITION 1
                        </p>
                      </div>
                    </div>
                    <span className="font-label-mono text-label-mono text-warning-ochre">PENDING</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 04 · Ledger */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12" id="reports">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-quiet-border bg-warm-surface">
                <div className="flex items-center justify-between border-b border-quiet-border bg-surface-container-low px-5 py-3.5">
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    FINE LEDGER · SANDBOX
                  </span>
                  <span className="font-label-mono text-label-mono text-burnt-sienna">
                    10.00 ETB / DAY RATE
                  </span>
                </div>
                <div className="space-y-4 p-5">
                  <div className="flex items-center justify-between border-b border-quiet-border pb-3">
                    <div>
                      <p className="font-body text-body font-medium text-library-ink">
                        Overdue fine · LT-C-DEMO002
                      </p>
                      <p className="font-label-mono text-label-mono text-quiet-ink">
                        6 DAYS × 10.00 ETB / DAY
                      </p>
                    </div>
                    <span className="font-section-title text-section-title text-burnt-sienna">60.00 ETB</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-label-mono text-label-mono text-quiet-ink">
                      SANDBOX SETTLEMENT · NO REAL FUNDS
                    </span>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-pine-night px-3 py-1.5 font-label-mono text-label-mono text-warm-surface"
                    >
                      <CreditCard className="h-3.5 w-3.5" strokeWidth={2} />
                      PAY SANDBOX
                    </Link>
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-5">
              <span className="mb-3 block font-label-mono text-label-mono text-burnt-sienna">
                04 · LEDGER
              </span>
              <h2 className="mb-4 font-page-title text-page-title text-library-ink">
                Fines &amp; sandbox payment
              </h2>
              <p className="mb-6 font-body-lg text-body-lg text-quiet-ink">
                Transparent daily fine calculation with itemized ledger entries. Patrons can settle
                balances using the built-in sandbox payment flow for demonstration and testing.
              </p>
              <ul className="space-y-2.5 border-t border-quiet-border pt-5">
                {[
                  'Itemized overdue fine ledger',
                  'Instant receipt & standing restoration',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 font-body text-body text-library-ink">
                    <Check className="h-4 w-4 shrink-0 text-success-pine" strokeWidth={2} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-quiet-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 md:flex-row">
          <p className="font-label-mono text-label-mono text-quiet-ink">
            LibTrack · Group 8 · Synthetic data only — no real personal or payment data.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/catalog"
              className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink"
            >
              Catalog
            </Link>
            <Link
              href="/circulation"
              className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink"
            >
              Circulation
            </Link>
            <Link
              href="/reports"
              className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink"
            >
              Reports
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
