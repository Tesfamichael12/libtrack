import Link from 'next/link';
import { BookOpen, ShieldCheck, Users } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
          <BookOpen className="h-3.5 w-3.5" />
          Group 8 · SCM + SCD
        </div>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
          LibTrack
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          Campus library book borrowing, member management, fines, notifications, and reports —
          built as seven independently deployable components.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ShieldCheck className="h-4 w-4" />
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Users className="h-4 w-4" />
            Open dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
