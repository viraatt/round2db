import { useCallback, useEffect, useState } from 'react';
import api from '../api';

const POLL_INTERVAL_MS = 30000;

// Safely read the requestsSeenAt timestamp from localStorage.
function readRequestsSeenAt() {
  try {
    return window.localStorage.getItem('requestsSeenAt') || '';
  } catch {
    return '';
  }
}

// Poll derived incoming pending and outgoing notification counts every 30 seconds.
export default function useRequestCounts(user, activeCommunityId) {
  const [incomingCount, setIncomingCount] = useState(0);
  const [myRequestsCount, setMyRequestsCount] = useState(0);

  // Fetch counts and outgoing requests to derive unseen updates plus overdue loans.
  const refreshCounts = useCallback(async function fetchCounts() {
    if (!user || !activeCommunityId) {
      setIncomingCount(0);
      setMyRequestsCount(0);
      return;
    }

    try {
      const [countsRes, outgoingRes] = await Promise.all([
        api.get('/requests/counts'),
        api.get('/requests/outgoing', { params: { limit: 50 } })
      ]);

      const { incomingPending, overdueLoans } = countsRes.data;
      const seenAt = readRequestsSeenAt();
      const seenMs = seenAt ? Date.parse(seenAt) : 0;
      const unseenOutgoing = (outgoingRes.data.requests || []).filter(function isUnseen(req) {
        return Date.parse(req.updatedAt) > seenMs;
      }).length;

      setIncomingCount(incomingPending || 0);
      setMyRequestsCount(unseenOutgoing + (overdueLoans || 0));
    } catch {
      // Keep existing badge counts if a background poll fails.
    }
  }, [user, activeCommunityId]);

  // Poll on mount, every 30s, and whenever My Requests marks updates as seen.
  useEffect(function setupPolling() {
    refreshCounts();
    if (!user || !activeCommunityId) {
      return undefined;
    }

    const timer = window.setInterval(refreshCounts, POLL_INTERVAL_MS);
    window.addEventListener('requests:seen', refreshCounts);

    return function cleanupPolling() {
      window.clearInterval(timer);
      window.removeEventListener('requests:seen', refreshCounts);
    };
  }, [user, activeCommunityId, refreshCounts]);

  return { incomingCount, myRequestsCount };
}
