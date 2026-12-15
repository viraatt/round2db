import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api';
import { useAuth } from '../AuthContext';
import useRequestCounts from '../hooks/useRequestCounts';

// Render navigation and controls for the active community and session.
export default function Navbar() {
  const { user, activeCommunityId, changeActiveCommunity, logout } = useAuth();
  const { incomingCount, myRequestsCount } = useRequestCounts(user, activeCommunityId);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Switch the active community and surface any membership or network errors.
  async function handleCommunityChange(event) {
    setError('');
    try {
      await changeActiveCommunity(event.target.value);
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not change community'));
    }
  }

  // End the session and return to the login page.
  async function handleLogout() {
    setError('');
    try {
      await logout();
      navigate('/login');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not log out'));
    }
  }

  // Render a joined community in the active-community selector.
  function renderCommunityOption(community) {
    const communityId = community._id || community.id;
    return <option key={communityId} value={communityId}>{community.name}</option>;
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link className="text-xl font-bold text-campus-700" to="/">CampusShare</Link>
        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <>
              <Link className="text-sm font-medium hover:text-campus-700" to="/browse">
                Browse
              </Link>
              <Link className="text-sm font-medium hover:text-campus-700" to="/my-items">
                My Items
              </Link>
              <Link className="text-sm font-medium hover:text-campus-700" to="/items/new">
                Add Item
              </Link>
              <Link className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-campus-700" to="/requests/incoming">
                <span>Incoming</span>
                {incomingCount > 0 && (
                  <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                    {incomingCount}
                  </span>
                )}
              </Link>
              <Link className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-campus-700" to="/requests/outgoing">
                <span>My Requests</span>
                {myRequestsCount > 0 && (
                  <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                    {myRequestsCount}
                  </span>
                )}
              </Link>
              <Link className="text-sm font-medium hover:text-campus-700" to="/onboarding">
                Communities
              </Link>
              <label className="sr-only" htmlFor="active-community">Active community</label>
              <select
                className="max-w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                id="active-community"
                onChange={handleCommunityChange}
                value={user.activeCommunity?._id || user.activeCommunity?.id || ''}
              >
                <option value="">Choose community</option>
                {(user.communities || []).map(renderCommunityOption)}
              </select>
              <span className="hidden text-sm text-slate-600 sm:inline">{user.name}</span>
              <button
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                onClick={handleLogout}
                type="button"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link className="text-sm font-medium hover:text-campus-700" to="/login">Log in</Link>
              <Link className="rounded-lg bg-campus-600 px-3 py-2 text-sm font-semibold text-white hover:bg-campus-700" to="/register">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
      {error && <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-red-700">{error}</p>}
    </header>
  );
}
