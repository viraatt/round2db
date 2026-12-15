import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);

// Provide the authenticated user and active-community controls to the app.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [activeCommunityId, setActiveCommunityId] = useState('');
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Keep the request interceptor aligned with the user's active community.
  function storeActiveCommunity(communityId) {
    if (communityId) {
      window.localStorage.setItem('activeCommunityId', communityId);
      setActiveCommunityId(communityId);
    } else {
      window.localStorage.removeItem('activeCommunityId');
      setActiveCommunityId('');
    }
  }

  // Refresh the current user and synchronize the active-community header.
  async function refreshUser() {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data.user);
      const activeId = response.data.user.activeCommunity?._id
        || response.data.user.activeCommunity?.id
        || '';
      storeActiveCommunity(activeId);
      setAuthError('');
      return response.data.user;
    } catch (error) {
      if (error.response?.status === 401) {
        setUser(null);
        storeActiveCommunity('');
        setAuthError('');
        return null;
      }

      setAuthError(error.response?.data?.message || 'Unable to reach the server');
      return null;
    } finally {
      setLoading(false);
    }
  }

  // Accept a successful login response and store its active community.
  function acceptUser(nextUser) {
    setUser(nextUser);
    const activeId = nextUser.activeCommunity?._id || nextUser.activeCommunity?.id || '';
    storeActiveCommunity(activeId);
    setAuthError('');
  }

  // Persist an active community that is already in the user's membership list.
  async function changeActiveCommunity(communityId) {
    const response = await api.patch('/communities/active', { communityId });
    const activeCommunity = response.data.community;
    // Replace the active-community field without discarding other user data.
    function updateActiveCommunity(currentUser) {
      return { ...currentUser, activeCommunity };
    }

    setUser(updateActiveCommunity);
    storeActiveCommunity(activeCommunity._id || activeCommunity.id);
    return activeCommunity;
  }

  // Clear the local session only after the logout endpoint succeeds.
  async function logout() {
    await api.post('/auth/logout');
    setUser(null);
    storeActiveCommunity('');
  }

  // Load a session once when the provider is mounted.
  useEffect(function loadCurrentUser() {
    refreshUser();
  }, []);

  // Keep the context object stable when its exposed state has not changed.
  function createContextValue() {
    return {
      user,
      activeCommunityId,
      loading,
      authError,
      acceptUser,
      refreshUser,
      changeActiveCommunity,
      logout
    };
  }

  const value = useMemo(createContextValue, [user, activeCommunityId, loading, authError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Read the authentication context from a component.
export function useAuth() {
  return useContext(AuthContext);
}
