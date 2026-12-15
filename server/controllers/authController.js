const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

// Define the shared authentication cookie settings.
function authCookieOptions(includeExpiry) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    ...(includeExpiry ? { maxAge: 24 * 60 * 60 * 1000 } : {}),
    path: '/'
  };
}

// Register a user and return a safe profile without starting a session.
const register = asyncHandler(async function registerUser(req, res) {
  const result = await authService.registerUser(req.body);
  res.status(201).json({ user: result.user });
});

// Authenticate a user and set their authentication cookie.
const login = asyncHandler(async function loginUser(req, res) {
  const result = await authService.loginUser(req.body);
  res.cookie('token', result.token, authCookieOptions(true));
  res.status(200).json({ user: result.user });
});

// Clear the authentication cookie.
function logout(req, res) {
  res.clearCookie('token', authCookieOptions(false));
  res.status(200).json({ message: 'Logged out' });
}

// Return the authenticated user's safe profile.
const me = asyncHandler(async function getCurrentUser(req, res) {
  const user = await authService.presentUser(req.user);
  res.status(200).json({ user });
});

module.exports = { login, logout, me, register };
