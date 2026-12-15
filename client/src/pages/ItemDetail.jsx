import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';
import Toast from '../components/Toast';

// Return today's UTC date formatted as YYYY-MM-DD for date inputs.
function todayUtcString() {
  return new Date().toISOString().slice(0, 10);
}

// Display a single item's details, owner actions, and borrow request form.
export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, activeCommunityId } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [fromDate, setFromDate] = useState(todayUtcString());
  const [toDate, setToDate] = useState(todayUtcString());
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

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
          const loaded = response.data.item;
          setItem(loaded);
          const defaultDate = loaded.nextFreeFrom || todayUtcString();
          setFromDate(defaultDate);
          setToDate(defaultDate);
        }
      } catch (requestError) {
        if (active) {
          const msg = errorMessage(requestError, 'Could not load item');
          setError(msg);
          setToast({ type: 'error', message: msg });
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
      const msg = errorMessage(requestError, 'Could not delete item');
      setError(msg);
      setToast({ type: 'error', message: msg });
      setDeleting(false);
    }
  }

  // Check if selected dates overlap any booked range on this item.
  function findOverlappingRange(fromStr, toStr, ranges) {
    return (ranges || []).find(function isOverlap(range) {
      return fromStr <= range.toDate && toStr >= range.fromDate;
    });
  }

  // Submit a borrow request for this item and show toast feedback.
  async function handleRequestSubmit(event) {
    event.preventDefault();
    if (toDate < fromDate) {
      setToast({ type: 'error', message: 'To date must be on or after from date' });
      return;
    }

    const conflict = findOverlappingRange(fromDate, toDate, item?.bookedRanges);
    if (conflict) {
      setToast({
        type: 'error',
        message: `Selected dates overlap existing booking (${conflict.fromDate} to ${conflict.toDate})`
      });
      return;
    }

    setSubmitting(true);
    setToast(null);
    try {
      await api.post('/requests', {
        itemId: id,
        fromDate,
        toDate,
        message: message.trim()
      });
      setMessage('');
      setToast({ type: 'success', message: 'Borrow request sent!' });
    } catch (requestError) {
      setToast({ type: 'error', message: errorMessage(requestError, 'Could not send request') });
    } finally {
      setSubmitting(false);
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
        <Toast onDismiss={function closeToast() { setToast(null); }} toast={toast} />
      </main>
    );
  }

  const currentUserId = user?.id || user?._id || '';
  const isOwner = item && String(item.owner?.id) === String(currentUserId);
  const isLent = item && item.status === 'lent';
  const minRequestDate = (item && item.nextFreeFrom) || todayUtcString();
  const overlapConflict = item ? findOverlappingRange(fromDate, toDate, item.bookedRanges) : null;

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
                <p className="mt-1 text-sm capitalize text-slate-500">
                  {item.category} · {item.condition} condition · Shared by {item.owner?.name || 'Member'}
                </p>
                <p className={`mt-1.5 text-sm font-medium ${item.nextFreeFrom ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {item.nextFreeFrom ? `Next free from ${item.nextFreeFrom}` : 'Available now'}
                </p>
              </div>
              {isLent ? (
                <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                  Lent
                </span>
              ) : (
                <StatusBadge status={item.status} />
              )}
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                {item.description || 'No description provided.'}
              </p>
            </div>

            {isOwner ? (
              <div className="mt-6 border-t border-slate-100 pt-5">
                {item.activeLoan && (
                  <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span>
                      Lent to <strong>{item.activeLoan.borrowerName}</strong> until {item.activeLoan.toDate}
                    </span>
                    {item.activeLoan.isOverdue && (
                      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        <span className="mr-1.5 h-2 w-2 rounded-full bg-red-600" />
                        Overdue by {item.activeLoan.daysOverdue} day{item.activeLoan.daysOverdue === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                )}
                {isLent && (
                  <p className="mb-3 text-xs text-slate-500">Editing is disabled while this item is lent.</p>
                )}
                <div className="flex flex-wrap gap-3">
                  {!isLent && (
                    <Link
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      to={`/items/${item.id}/edit`}
                    >
                      Edit item
                    </Link>
                  )}
                  <button
                    className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    disabled={deleting}
                    onClick={handleDelete}
                    type="button"
                  >
                    {deleting ? 'Deleting...' : 'Delete item'}
                  </button>
                </div>
              </div>
            ) : (
              <section className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-base font-semibold text-slate-900">Request to borrow</h2>
                {isLent && (
                  <p className="mt-1 text-sm text-amber-700">
                    Currently lent, you can book later dates.
                  </p>
                )}
                {item.bookedRanges && item.bookedRanges.length > 0 && (
                  <p className="mt-1 text-xs text-slate-600">
                    Booked:{' '}
                    {item.bookedRanges.map(function formatRange(r) {
                      return `${r.fromDate} to ${r.toDate}`;
                    }).join(', ')}
                  </p>
                )}
                <form className="mt-4 space-y-4" onSubmit={handleRequestSubmit}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700" htmlFor="req-from">From date</label>
                      <input
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                        disabled={submitting || Boolean(overlapConflict)}
                        id="req-from"
                        min={minRequestDate}
                        onChange={function onFromChange(e) { setFromDate(e.target.value); }}
                        required
                        type="date"
                        value={fromDate}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700" htmlFor="req-to">To date</label>
                      <input
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                        disabled={submitting || Boolean(overlapConflict)}
                        id="req-to"
                        min={fromDate > minRequestDate ? fromDate : minRequestDate}
                        onChange={function onToChange(e) { setToDate(e.target.value); }}
                        required
                        type="date"
                        value={toDate}
                      />
                    </div>
                  </div>
                  {overlapConflict && (
                    <p className="text-xs font-medium text-red-600">
                      Dates overlap booked range ({overlapConflict.fromDate} to {overlapConflict.toDate}).
                    </p>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="req-message">Message (optional)</label>
                    <textarea
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                      disabled={submitting || Boolean(overlapConflict)}
                      id="req-message"
                      onChange={function onMessageChange(e) { setMessage(e.target.value); }}
                      placeholder="When and where can you pick it up?"
                      rows={3}
                      value={message}
                    />
                  </div>
                  <button
                    className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={submitting || Boolean(overlapConflict)}
                    type="submit"
                  >
                    {submitting ? 'Sending...' : 'Send request'}
                  </button>
                </form>
              </section>
            )}
          </div>
        </article>
      )}
      <Toast onDismiss={function closeToast() { setToast(null); }} toast={toast} />
    </main>
  );
}
