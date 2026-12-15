import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';

// Display a single item's details and owner management actions.
export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, activeCommunityId } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Load the item details for the active community.
  useEffect(function loadItem() {
    if (!activeCommunityId) {
      setLoading(false);
      return;
    }

    let active = true;

    // Fetch the item by ID and store it or surface any access error.
    async function fetchItem() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/items/${id}`);
        if (active) {
          setItem(response.data.item);
        }
      } catch (requestError) {
        if (active) {
          setError(errorMessage(requestError, 'Could not load item'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchItem();
    return function cancelLoad() {
      active = false;
    };
  }, [id, activeCommunityId]);

  // Confirm and delete the item when requested by its owner.
  async function handleDelete() {
    if (!window.confirm('Delete this item? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    setError('');
    try {
      await api.delete(`/items/${id}`);
      navigate('/my-items');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not delete item'));
      setDeleting(false);
    }
  }

  if (!activeCommunityId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-700">Choose an active community to view items.</p>
          <Link className="mt-4 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white" to="/onboarding">
            Choose community
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
      </main>
    );
  }

  if (error && !item) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
        <Link className="mt-4 inline-block text-sm font-medium text-campus-700 hover:underline" to="/browse">
          Back to Browse
        </Link>
      </main>
    );
  }

  const currentUserId = user?.id || user?._id || '';
  const isOwner = item && String(item.owner?.id) === String(currentUserId);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link className="text-sm font-medium text-campus-700 hover:underline" to="/browse">
        &larr; Back to Browse
      </Link>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {item && (
        <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {item.imageUrl && (
            <img alt={item.title} className="max-h-80 w-full bg-slate-100 object-cover" src={item.imageUrl} />
          )}
          <div className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{item.title}</h1>
                <p className="mt-1 text-sm text-slate-500 capitalize">
                  {item.category} · {item.condition} condition · Shared by {item.owner?.name || 'Member'}
                </p>
              </div>
              <StatusBadge status={item.status} />
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                {item.description || 'No description provided.'}
              </p>
            </div>

            {isOwner && (
              <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                <Link
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  to={`/items/${item.id}/edit`}
                >
                  Edit item
                </Link>
                <button
                  className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  disabled={deleting}
                  onClick={handleDelete}
                  type="button"
                >
                  {deleting ? 'Deleting...' : 'Delete item'}
                </button>
              </div>
            )}
          </div>
        </article>
      )}
    </main>
  );
}
