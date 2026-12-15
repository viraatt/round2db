import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';
import Toast from '../components/Toast';

// Render outgoing borrow requests created by the current user.
export default function MyRequests() {
  const { activeCommunityId } = useAuth();
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState(null);

  // Mark outgoing request updates as seen when My Requests is opened.
  useEffect(function markRequestsSeen() {
    if (!activeCommunityId) {
      return;
    }
    try {
      window.localStorage.setItem('requestsSeenAt', new Date().toISOString());
      window.dispatchEvent(new Event('requests:seen'));
    } catch {
      // Ignore storage failures in restricted browser contexts.
    }
  }, [activeCommunityId]);

  // Load outgoing requests whenever the active community or page changes.
  useEffect(function loadOutgoing() {
    if (!activeCommunityId) {
      setRequests([]);
      setTotalPages(1);
      return;
    }

    let active = true;

    // Fetch a page of outgoing requests for the signed-in borrower.
    async function fetchOutgoing() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/requests/outgoing', { params: { page, limit: 15 } });
        if (active) {
          setRequests(response.data.requests);
          setTotalPages(response.data.totalPages);
        }
      } catch (requestError) {
        if (active) {
          const msg = errorMessage(requestError, 'Could not load your requests');
          setError(msg);
          setToast({ type: 'error', message: msg });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchOutgoing();
    return function cancelLoad() {
      active = false;
    };
  }, [activeCommunityId, page]);

  // Cancel a pending or approved borrow request as the borrower.
  async function handleCancel(requestId) {
    setBusyId(requestId);
    setToast(null);
    try {
      const response = await api.patch(`/requests/${requestId}/cancel`);
      const updated = response.data.request;
      setRequests(function replaceRequest(current) {
        return current.map(function mapItem(req) {
          return req.id === requestId ? updated : req;
        });
      });
      setToast({ type: 'success', message: 'Request cancelled' });
    } catch (requestError) {
      setToast({ type: 'error', message: errorMessage(requestError, 'Could not cancel request') });
    } finally {
      setBusyId('');
    }
  }

  if (!activeCommunityId) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">No active community selected</h1>
          <p className="mt-2 text-sm text-slate-600">Select a community to view your borrow requests.</p>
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
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My requests</h1>
          <p className="mt-1 text-sm text-slate-600">Track items you asked to borrow.</p>
        </div>
        <Link
          className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
          to="/browse"
        >
          Browse items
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
            return <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-slate-100" key={n} />;
          })}
        </div>
      ) : requests.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-medium text-slate-800">You have not sent any requests yet.</p>
          <Link
            className="mt-4 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700"
            to="/browse"
          >
            Browse items
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            {requests.map(function renderRequest(req) {
              const canCancel = req.status === 'pending' || req.status === 'approved';
              return (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={req.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <Link className="text-base font-semibold text-slate-900 hover:text-campus-700" to={`/items/${req.item?.id}`}>
                          {req.item?.title || 'Item'}
                        </Link>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="mt-1 text-sm text-slate-600">
                        Owner: <strong>{req.owner?.name || 'Member'}</strong> · {req.fromDate} to {req.toDate}
                      </p>
                      {req.message && <p className="mt-1.5 text-sm text-slate-500">"{req.message}"</p>}
                    </div>

                    {canCancel && (
                      <button
                        className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        disabled={busyId === req.id}
                        onClick={function onCancel() { handleCancel(req.id); }}
                        type="button"
                      >
                        {busyId === req.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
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
      <Toast onDismiss={function closeToast() { setToast(null); }} toast={toast} />
    </main>
  );
}
