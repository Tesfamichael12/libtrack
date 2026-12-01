import Link from 'next/link';
import { BookOpen } from 'lucide-react';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">LibTrack Login</h1>
            <p className="text-sm text-slate-500">Campus Library Portal</p>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          Login form placeholder. The authentication component (M1 · auth-service) will implement
          JWT login and role-based access here.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
