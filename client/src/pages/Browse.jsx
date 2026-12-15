import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';

const CATEGORIES = ['books', 'tools', 'electronics', 'sports', 'stationery', 'other'];
const STATUSES = ['available', 'lent', 'returning'];

// Render the active community's searchable, filterable, paginated item catalog.
export default function Browse() {
  const { activeCommunityId } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load items whenever the active community, filters, search term, or page changes.
  useEffect(function loadBrowseItems() {
    if (!activeCommunityId) {
      setItems([]);
      setTotal(0);
      setTotalPages(1);
      return;
    }

    let active = true;

    // Fetch a filtered page of items from the active community.
    async function fetchItems() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/items', {
          params: { search, category, status, page, limit: 12 }
        });
        if (active) {
          setItems(response.data.items);
          setTotal(response.data.total);
          setTotalPages(response.data.totalPages);
        }
      } catch (requestError) {
        if (active) {
          setError(errorMessage(requestError, 'Could not load items'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchItems();
    return function cancelLoad() {
      active = false;
    };
  }, [activeCommunityId, search, category, status, page]);

  // Apply the typed search query and reset to the first page.
  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  // Update category filter and reset pagination.
  function handleCategoryChange(event) {
    setPage(1);
    setCategory(event.target.value);
  }

  // Update status filter and reset pagination.
  function handleStatusChange(event) {
    setPage(1);
    setStatus(event.target.value);
  }

  // Clear all active filters and search text.
  function handleResetFilters() {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setStatus('');
    setPage(1);
  }

  // Render a single item card linking to its detail page.
  function renderItemCard(item) {
    return (
      <Link
        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-campus-300"
        key={item.id}
        to={`/items/${item.id}`}
      >
        <div>
          {item.imageUrl ? (
            <img
              alt={item.title}
              className="mb-3 h-40 w-full rounded-lg bg-slate-100 object-cover"
              src={item.imageUrl}
            />
          ) : (
            <div className="mb-3 flex h-40 w-full items-center justify-center rounded-lg bg-slate-100 text-xs font-medium uppercase tracking-wide text-slate-400">
              {item.category}
            </div>
          )}
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
            {item.status === 'lent' ? (
              <span className="shrink-0 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
                Lent
              </span>
            ) : (
              <StatusBadge status={item.status} />
            )}
          </div>
          <p className={`mt-1 text-xs font-medium ${item.nextFreeFrom ? 'text-amber-700' : 'text-emerald-700'}`}>
            {item.nextFreeFrom ? `Next free from ${item.nextFreeFrom}` : 'Available now'}
          </p>
          {item.description && (
            <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{item.description}</p>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="capitalize">{item.category} · {item.condition}</span>
          <span>By {item.owner?.name || 'Member'}</span>
        </div>
      </Link>
    );
  }

  if (!activeCommunityId) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">No active community selected</h1>
          <p className="mt-2 text-sm text-slate-600">
            Join or choose a community to browse shared items.
          </p>
          <Link
            className="mt-5 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
            to="/onboarding"
          >
            Choose community
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Browse items</h1>
          <p className="text-sm text-slate-600">{total} item{total === 1 ? '' : 's'} in your active community</p>
        </div>
        <Link
          className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
          to="/items/new"
        >
          Add item
        </Link>
      </div>

      <form className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4" onSubmit={handleSearchSubmit}>
        <input
          aria-label="Search items"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          onChange={function onSearchInput(e) { setSearchInput(e.target.value); }}
          placeholder="Search title or description..."
          type="text"
          value={searchInput}
        />
        <select
          aria-label="Filter by category"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize"
          onChange={handleCategoryChange}
          value={category}
        >
          <option value="">All categories</option>
          {CATEGORIES.map(function renderCategory(cat) {
            return <option key={cat} value={cat}>{cat}</option>;
          })}
        </select>
        <div className="flex gap-2">
          <select
            aria-label="Filter by status"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize"
            onChange={handleStatusChange}
            value={status}
          >
            <option value="">All statuses</option>
            {STATUSES.map(function renderStatus(st) {
              return <option key={st} value={st}>{st}</option>;
            })}
          </select>
          <button
            className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
            type="submit"
          >
            Search
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(function renderSkeleton(n) {
            return <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-slate-100" key={n} />;
          })}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-medium text-slate-800">No items match your filters.</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing filters or share the first item in this community.</p>
          {(search || category || status) && (
            <button
              className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
              onClick={handleResetFilters}
              type="button"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(renderItemCard)}
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
              disabled={page <= 1}
              onClick={function goPrev() { setPage(page - 1); }}
              type="button"
            >
              Previous
            </button>
            <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
            <button
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
              disabled={page >= totalPages}
              onClick={function goNext() { setPage(page + 1); }}
              type="button"
            >
              Next
            </button>
          </div>
        </>
      )}
    </main>
  );
}
