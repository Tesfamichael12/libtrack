'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { Book, BookCopy } from '@/lib/types';

export default function CatalogPage() {
  const { token, user } = useAuth();
  const staff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  const [bookForm, setBookForm] = useState({
    isbn: '',
    title: '',
    author: '',
    publisher: '',
    category: '',
    description: '',
  });
  const [copyForm, setCopyForm] = useState({
    bookId: '',
    barcode: '',
    shelfCode: '',
    condition: 'Good',
  });
  const [busy, setBusy] = useState(false);

  async function loadBooks(filters?: { q?: string; category?: string; availableOnly?: boolean }) {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      const currentQ = filters?.q ?? q;
      const currentCategory = filters?.category ?? category;
      const currentAvailable = filters?.availableOnly ?? availableOnly;
      if (currentQ.trim()) params.set('q', currentQ.trim());
      if (currentCategory.trim()) params.set('category', currentCategory.trim());
      if (currentAvailable) params.set('availableOnly', 'true');
      const suffix = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest<Book[]>(`/books${suffix}`, { token });
      setBooks(data);
      if (data.length && !copyForm.bookId) {
        setCopyForm((current) => ({ ...current, bookId: data[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalog.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      void loadBooks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleSearch(event: FormEvent) {
    event.preventDefault();
    await loadBooks({ q, category, availableOnly });
  }

  async function handleClearFilters() {
    setQ('');
    setCategory('');
    setAvailableOnly(false);
    await loadBooks({ q: '', category: '', availableOnly: false });
  }

  async function handleCreateBook(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest<Book>('/books', {
        method: 'POST',
        token,
        body: {
          isbn: bookForm.isbn,
          title: bookForm.title,
          author: bookForm.author,
          publisher: bookForm.publisher || undefined,
          category: bookForm.category,
          description: bookForm.description || undefined,
        },
      });
      setSuccess(`Book "${bookForm.title}" created.`);
      setBookForm({ isbn: '', title: '', author: '', publisher: '', category: '', description: '' });
      await loadBooks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create book.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddCopy(event: FormEvent) {
    event.preventDefault();
    if (!token || !copyForm.bookId) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const copy = await apiRequest<BookCopy>(`/books/${copyForm.bookId}/copies`, {
        method: 'POST',
        token,
        body: {
          barcode: copyForm.barcode || undefined,
          shelfCode: copyForm.shelfCode || undefined,
          condition: copyForm.condition || undefined,
        },
      });
      setSuccess(`Copy ${copy.barcode} added.`);
      setCopyForm({ bookId: copyForm.bookId, barcode: '', shelfCode: '', condition: 'Good' });
      await loadBooks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add copy.');
    } finally {
      setBusy(false);
    }
  }

  const totalCopies = books.reduce((sum, book) => sum + book.totalCopies, 0);
  const availableCopies = books.reduce((sum, book) => sum + book.availableCopies, 0);

  return (
    <AppShell title="Catalog">
      <PageHeader
        eyebrow="CATALOG · CATALOG-SERVICE"
        title="Catalog & copy inventory"
        subtitle={
          staff
            ? 'Search books, inspect copy availability, and manage the library collection.'
            : 'Search books and inspect copy availability across campus.'
        }
        aside={
          <span className="font-label-mono text-label-mono text-quiet-ink">
            {staff ? 'STAFF VIEW · LIBRARIAN / ADMIN' : 'PATRON VIEW'}
          </span>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {success ? <Alert kind="success">{success}</Alert> : null}

      <section className="rounded-xl border border-quiet-border bg-warm-surface p-6">
        <form className="grid grid-cols-1 items-end gap-4 md:grid-cols-12" onSubmit={handleSearch}>
          <div className="md:col-span-4">
            <label
              className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink"
              htmlFor="catalog-search"
            >
              Search
            </label>
            <Input
              id="catalog-search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Title, author, ISBN, category"
            />
          </div>
          <div className="md:col-span-3">
            <label
              className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink"
              htmlFor="catalog-category"
            >
              Category
            </label>
            <Input
              id="catalog-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="e.g. Computer Science"
            />
          </div>
          <div className="flex items-center pb-2.5 md:col-span-3">
            <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
                className="rounded border-strong-border accent-burnt-sienna"
              />
              <span className="whitespace-nowrap font-body text-body text-library-ink">
                Available copies only
              </span>
            </label>
          </div>
          <div className="flex justify-end md:col-span-2">
            <Button type="submit" className="w-full">
              <Search className="h-4 w-4" strokeWidth={2} />
              Search
            </Button>
          </div>
        </form>
        <div className="mt-5 flex items-center justify-between gap-4 border-t border-quiet-border pt-4">
          <div className="font-label-mono text-label-mono text-quiet-ink">
            {books.length} TITLES · {totalCopies} PHYSICAL COPIES · {availableCopies} AVAILABLE
          </div>
          <button
            type="button"
            onClick={() => void handleClearFilters()}
            className="font-body text-body text-quiet-ink underline underline-offset-4 transition-colors duration-150 hover:text-burnt-sienna"
          >
            Clear filters
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className={`space-y-5 ${staff ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
          {loading ? (
            <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING CATALOG…
            </div>
          ) : books.length === 0 ? (
            <EmptyState title="No books found" description="Try changing your search filters." />
          ) : (
            books.map((book) => (
              <article
                key={book.id}
                className="rounded-xl border border-quiet-border bg-warm-surface p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-section-title text-section-title text-library-ink">
                      {book.title}
                    </h2>
                    <p className="mt-0.5 font-body text-body text-quiet-ink">
                      {book.author} · {book.category}
                    </p>
                    <p className="mt-1.5 font-label-mono text-label-mono text-quiet-ink">
                      ISBN {book.isbn}
                      {book.publisher ? ` · ${book.publisher}` : ''}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage-wash px-2.5 py-1 font-label-mono text-label-mono text-success-pine">
                    <span className="h-1.5 w-1.5 rounded-full bg-success-pine" />
                    {book.availableCopies}/{book.totalCopies} available
                  </span>
                </div>

                {book.description ? (
                  <p className="mt-3 font-body text-body text-quiet-ink">{book.description}</p>
                ) : null}

                <div className="mt-4 border-t border-quiet-border pt-4">
                  {book.copies?.length ? (
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-quiet-border">
                          {['BARCODE', 'SHELF CODE', 'CONDITION', 'STATUS'].map((heading, index) => (
                            <th
                              key={heading}
                              className={`py-2 font-label-mono text-label-mono font-medium text-quiet-ink ${
                                index === 3 ? 'text-right' : ''
                              }`}
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-quiet-border font-body text-body">
                        {book.copies.map((copy) => (
                          <tr key={copy.id}>
                            <td className="py-2.5 font-label-mono text-label-mono text-library-ink">
                              {copy.barcode}
                            </td>
                            <td className="py-2.5 text-quiet-ink">
                              {copy.shelfCode || 'No shelf'}
                            </td>
                            <td className="py-2.5 text-quiet-ink">
                              {copy.condition || 'Good'}
                            </td>
                            <td className="py-2.5 text-right">
                              <StatusBadge status={copy.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="font-label-mono text-label-mono text-quiet-ink">
                      NO PHYSICAL COPIES YET.
                    </p>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        {staff ? (
          <aside className="space-y-6 rounded-xl border border-quiet-border bg-warm-surface p-6 lg:sticky lg:top-20 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-quiet-border pb-4">
              <h2 className="font-section-title text-section-title text-library-ink">Staff tools</h2>
              <span className="font-label-mono text-label-mono text-quiet-ink">CATALOG-SERVICE</span>
            </div>

            <form className="space-y-3.5" onSubmit={handleCreateBook}>
              <h3 className="font-section-title text-section-title text-library-ink">Add book</h3>
              <div className="grid grid-cols-2 gap-3">
                <Field label="ISBN">
                  <Input
                    required
                    value={bookForm.isbn}
                    onChange={(event) => setBookForm({ ...bookForm, isbn: event.target.value })}
                    placeholder="978-…"
                  />
                </Field>
                <Field label="Category">
                  <Input
                    required
                    value={bookForm.category}
                    onChange={(event) => setBookForm({ ...bookForm, category: event.target.value })}
                    placeholder="Computer Science"
                  />
                </Field>
              </div>
              <Field label="Title">
                <Input
                  required
                  value={bookForm.title}
                  onChange={(event) => setBookForm({ ...bookForm, title: event.target.value })}
                  placeholder="Book title"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Author">
                  <Input
                    required
                    value={bookForm.author}
                    onChange={(event) => setBookForm({ ...bookForm, author: event.target.value })}
                    placeholder="Author name"
                  />
                </Field>
                <Field label="Publisher">
                  <Input
                    value={bookForm.publisher}
                    onChange={(event) => setBookForm({ ...bookForm, publisher: event.target.value })}
                    placeholder="Publisher"
                  />
                </Field>
              </div>
              <Field label="Description">
                <Textarea
                  rows={2}
                  value={bookForm.description}
                  onChange={(event) => setBookForm({ ...bookForm, description: event.target.value })}
                  placeholder="Brief catalog note"
                />
              </Field>
              <Button type="submit" className="w-full" disabled={busy}>
                <Plus className="h-4 w-4" strokeWidth={2} />
                {busy ? 'Saving…' : 'Create book'}
              </Button>
            </form>

            <div className="border-t border-quiet-border" />

            <form className="space-y-3.5" onSubmit={handleAddCopy}>
              <h3 className="font-section-title text-section-title text-library-ink">
                Add physical copy
              </h3>
              <Field label="Book">
                <Select
                  required
                  value={copyForm.bookId}
                  onChange={(event) => setCopyForm({ ...copyForm, bookId: event.target.value })}
                >
                  <option value="">Select a book…</option>
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Barcode" hint="Leave blank to auto-generate.">
                <Input
                  value={copyForm.barcode}
                  onChange={(event) => setCopyForm({ ...copyForm, barcode: event.target.value })}
                  placeholder="LT-C-…"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Shelf code">
                  <Input
                    value={copyForm.shelfCode}
                    onChange={(event) => setCopyForm({ ...copyForm, shelfCode: event.target.value })}
                    placeholder="A-01"
                  />
                </Field>
                <Field label="Condition">
                  <Input
                    value={copyForm.condition}
                    onChange={(event) => setCopyForm({ ...copyForm, condition: event.target.value })}
                    placeholder="Good"
                  />
                </Field>
              </div>
              <Button type="submit" className="w-full" disabled={busy || !copyForm.bookId}>
                <Plus className="h-4 w-4" strokeWidth={2} />
                {busy ? 'Saving…' : 'Create copy'}
              </Button>
            </form>
          </aside>
        ) : null}
      </section>
    </AppShell>
  );
}
