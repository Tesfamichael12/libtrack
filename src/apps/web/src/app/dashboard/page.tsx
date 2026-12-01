import Link from 'next/link';

const modules = [
  ['Catalog', 'Search books and manage copy inventory'],
  ['Patrons', 'Register and validate library members'],
  ['Circulation', 'Borrow, return, renew, and reserve'],
  ['Fines', 'Assess fines and process sandbox payments'],
  ['Notifications', 'In-app and mock email reminders'],
  ['Reports', 'Operational and financial reports'],
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Library Modules</h1>
            <p className="mt-1 text-sm text-slate-500">
              Dashboard shell — ownership modules plug in as each component is implemented.
            </p>
          </div>
          <Link href="/login" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            Login
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(([name, description]) => (
            <div
              key={name}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="font-semibold text-slate-900">{name}</h2>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
