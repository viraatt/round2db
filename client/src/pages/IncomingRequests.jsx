import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';
import Toast from '../components/Toast';

// Render incoming borrow requests for items owned by the current user.
export default function IncomingRequests() {
  const { activeCommunityId } = useAuth();
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState(null);

  // Load incoming requests whenever the active community or page changes.
  useEffect(function loadIncoming() {
    if (!activeCommunityId) {
      setRequests([]);
      setTotalPages(1);
      return;
    }

    let active = true;

    // Fetch a page of incoming requests for the signed-in owner.
    async function fetchIncoming() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/requests/incoming', { params: { page, limit: 15 } });
        if (active) {
          setRequests(response.data.requests);
          setTotalPages(response.data.totalPages);
        }
      } catch (requestError) {
        if (active) {
          const msg = errorMessage(requestError, 'Could not load incoming requests');
          setError(msg);
          setToast({ type: 'error', message: msg });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchIncoming();
    return function cancelLoad() {
      active = false;
    };
  }, [activeCommunityId, page]);

  // Execute an allowed owner transition (approve, decline, pickup, return).
  async function handleAction(requestId, action, label) {
    setBusyId(requestId);
    setToast(null);
    try {
      const response = await api.patch(`/requests/${requestId}/${action}`);
      const updated = response.data.request;
      setRequests(function replaceRequest(current) {
        return current.map(function mapItem(req) {
          return req.id === requestId ? updated : req;
        });
      });
      setToast({ type: 'success', message: `Request ${label}` });
    } catch (requestError) {
      setToast({ type: 'error', message: errorMessage(requestError, `Could not ${action} request`) });
    } finally {
      setBusyId('');
    }
  }

  if (!activeCommunityId) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">No active community selected</h1>
          <p className="mt-2 text-sm text-slate-600">Select a community to view incoming borrow requests.</p>
          <Link className="mt-5 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white" to="/onboarding">
            Choose community
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Incoming requests</h1>
      <p className="mt-1 text-sm text-slate-600">Approve, decline, and track handovers for your items.</p>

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
          <p className="text-base font-medium text-slate-800">No incoming requests yet.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            {requests.map(function renderRequest(req) {
              const isBusy = busyId === req.id;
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
                        From <strong>{req.borrower?.name || 'Member'}</strong> · {req.fromDate} to {req.toDate}
                      </p>
                      {req.message && <p className="mt-1.5 text-sm text-slate-500">"{req.message}"</p>}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {req.status === 'pending' && (
                        <>
                          <button
                            className="rounded-lg bg-campus-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-campus-700 disabled:opacity-50"
                            disabled={isBusy}
                            onClick={function onApprove() { handleAction(req.id, 'approve', 'approved'); }}
                            type="button"
                          >
                            Approve
                          </button>
                          <button
                            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                            disabled={isBusy}
                            onClick={function onDecline() { handleAction(req.id, 'decline', 'declined'); }}
                            type="button"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {req.status === 'approved' && (
                        <button
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                          disabled={isBusy}
                          onClick={function onPickup() { handleAction(req.id, 'pickup', 'marked picked up'); }}
                          type="button"
                        >
                          Picked up
                        </button>
                      )}
                      {req.status === 'picked_up' && (
                        <button
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          disabled={isBusy}
                          onClick={function onReturn() { handleAction(req.id, 'return', 'marked returned'); }}
                          type="button"
                        >
                          Returned
                        </button>
                      )}
                    </div>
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
