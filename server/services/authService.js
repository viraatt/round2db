const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const normalizeCityKey = require('../utils/cityKey');
const { createToken } = require('../utils/token');

const COMMUNITY_FIELDS = 'name type city area visibility';

// Convert a user document to the safe response shape used by auth endpoints.
async function presentUser(user) {
  await user.populate([
    { path: 'communities', select: COMMUNITY_FIELDS },
    { path: 'activeCommunity', select: COMMUNITY_FIELDS }
  ]);

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    city: user.city,
    cityKey: user.cityKey,
    role: user.role,
    communities: user.communities || [],
    activeCommunity: user.activeCommunity || null
  };
}

// Register a user, hashing the password and normalizing their city key.
async function registerUser(input) {
  const email = input.email.trim().toLowerCase();
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError(409, 'Unable to register with these details');
  }

  const city = input.city.trim();
  const user = new User({
    name: input.name.trim(),
    email,
    passwordHash: await bcrypt.hash(input.password, 12),
    city,
    cityKey: normalizeCityKey(city)
  });

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(409, 'Unable to register with these details');
    }
    throw error;
  }

  return { user: await presentUser(user) };
}

// Authenticate with one generic error for unknown emails and wrong passwords.
async function loginUser(input) {
  const email = input.email.trim().toLowerCase();
  const user = await User.findOne({ email });
  const passwordMatches = user && await bcrypt.compare(input.password, user.passwordHash);

  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  return { user: await presentUser(user), token: createToken(user._id) };
}

module.exports = { loginUser, presentUser, registerUser };
