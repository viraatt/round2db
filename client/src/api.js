import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true
});

// Attach the selected community when one is stored in the signed-in session.
api.interceptors.request.use(function addCommunityHeader(config) {
  const activeCommunityId = window.localStorage.getItem('activeCommunityId');
  if (activeCommunityId) {
    config.headers['x-community-id'] = activeCommunityId;
  }
  return config;
});

// Extract a safe user-facing message from an API error.
export function errorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

export default api;
