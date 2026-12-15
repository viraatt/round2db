import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';

// Render the current user's listed items in the active community.
export default function MyItems() {
  const { activeCommunityId } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  // Reload the user's items when the active community or page changes.
  useEffect(function loadMyItems() {
    if (!activeCommunityId) {
      setItems([]);
      setTotalPages(1);
      return;
    }

    let active = true;

    // Fetch a page of items owned by the signed-in user.
    async function fetchMine() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/items/mine', { params: { page, limit: 12 } });
        if (active) {
          setItems(response.data.items);
          setTotalPages(response.data.totalPages);
        }
      } catch (requestError) {
        if (active) {
          setError(errorMessage(requestError, 'Could not load your items'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMine();
    return function cancelLoad() {
      active = false;
    };
  }, [activeCommunityId, page]);

  // Confirm and delete one of the user's items.
  async function handleDelete(itemId) {
    if (!window.confirm('Delete this item? This action cannot be undone.')) {
      return;
    }

    setDeletingId(itemId);
    setError('');
    try {
      await api.delete(`/items/${itemId}`);
      setItems(function removeDeleted(current) {
        return current.filter(function keepOther(item) {
          return item.id !== itemId;
        });
      });
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not delete item'));
    } finally {
      setDeletingId('');
    }
  }

  if (!activeCommunityId) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">No active community selected</h1>
          <p className="mt-2 text-sm text-slate-600">Select a community to view your shared items.</p>
          <Link className="mt-5 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white" to="/onboarding">
            Choose community
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">My items</h1>
        <Link
          className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
          to="/items/new"
        >
          Add item
        </Link>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map(function renderSkeleton(n) {
            return <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100" key={n} />;
          })}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-medium text-slate-800">You have not listed any items in this community yet.</p>
          <Link
            className="mt-4 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
            to="/items/new"
          >
            Add your first item
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            {items.map(function renderRow(item) {
              return (
                <div
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  key={item.id}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Link className="text-base font-semibold text-slate-900 hover:text-campus-700" to={`/items/${item.id}`}>
                        {item.title}
                      </Link>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {item.category} · {item.condition} condition
                    </p>
                    {item.activeLoan && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                        <span>
                          Lent to <strong>{item.activeLoan.borrowerName}</strong> until {item.activeLoan.toDate}
                        </span>
                        {item.activeLoan.isOverdue && (
                          <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 font-semibold text-red-700">
                            <span className="mr-1.5 h-2 w-2 rounded-full bg-red-600" />
                            Overdue by {item.activeLoan.daysOverdue} day{item.activeLoan.daysOverdue === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                    )}
                    {item.status === 'lent' && (
                      <p className="mt-1 text-xs text-slate-500">Editing disabled while lent.</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      to={`/items/${item.id}`}
                    >
                      View
                    </Link>
                    {item.status !== 'lent' && (
                      <Link
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        to={`/items/${item.id}/edit`}
                      >
                        Edit
                      </Link>
                    )}
                    <button
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      disabled={deletingId === item.id}
                      onClick={function onDeleteClick() { handleDelete(item.id); }}
                      type="button"
                    >
                      {deletingId === item.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              );
            })}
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
