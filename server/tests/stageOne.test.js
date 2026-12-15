process.env.JWT_SECRET = 'stage-one-test-secret';
process.env.CLIENT_URL = 'http://localhost:5173';

// Replace the User model with an isolated in-memory test double.
jest.mock('../models/User', function createUserMock() {
  class MockUser {
    // Copy persisted fields onto a simple document-shaped fixture.
    constructor(fields) {
      Object.assign(this, fields);
      this._id = 'user-test-id';
      this.communities = this.communities || [];
      this.activeCommunity = this.activeCommunity || null;
    }

    // Record a saved registration for assertions.
    async save() {
      MockUser.savedUser = this;
      return this;
    }

    // Match the Mongoose document method used by auth serialization.
    async populate() {
      return this;
    }
  }

  MockUser.findOne = jest.fn();
  MockUser.findById = jest.fn();
  MockUser.exists = jest.fn();
  return MockUser;
});

// Replace community persistence while retaining the discovery aggregation call.
jest.mock('../models/Community', function createCommunityMock() {
  class MockCommunity {
    // Copy community fields onto a simple document-shaped fixture.
    constructor(fields) {
      Object.assign(this, fields);
      this._id = 'community-test-id';
    }
  }

  MockCommunity.aggregate = jest.fn();
  MockCommunity.distinct = jest.fn();
  MockCommunity.find = jest.fn();
  MockCommunity.findById = jest.fn();
  MockCommunity.findOne = jest.fn();
  MockCommunity.deleteOne = jest.fn();
  return MockCommunity;
});

// Provide the collection name used by the community discovery lookup.
jest.mock('../models/Request', function createRequestMock() {
  return { collection: { name: 'requests' } };
});

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Community = require('../models/Community');
const normalizeCityKey = require('../utils/cityKey');

// Create a user-shaped test fixture compatible with auth serialization.
function makeUser(fields) {
  return {
    _id: fields._id || 'user-test-id',
    name: fields.name || 'Test User',
    email: fields.email || 'test@example.com',
    passwordHash: fields.passwordHash || '',
    city: fields.city || 'New York',
    cityKey: fields.cityKey || 'new york',
    role: fields.role || 'user',
    communities: fields.communities || [],
    activeCommunity: fields.activeCommunity || null,
    // Match the Mongoose document method used by auth serialization.
    populate: async function populateUser() {
      return this;
    }
  };
}

// Reset model stubs between HTTP tests.
beforeEach(function resetMockModels() {
  jest.clearAllMocks();
  User.savedUser = null;
});

// Exercise the cookie-backed authentication endpoints.
describe('Stage-one authentication routes', function authenticationRouteTests() {
  // Verify signup hashes passwords and derives a normalized city key.
  test('register stores a password hash and normalized city key', async function registerTest() {
    User.findOne.mockResolvedValue(null);

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A User',
        email: 'A.USER@example.com',
        password: 'a-safe-password',
        city: '  New   York  '
      });

    expect(response.status).toBe(201);
    expect(response.body.user.cityKey).toBe('new york');
    expect(User.savedUser.passwordHash).not.toBe('a-safe-password');
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  // Verify valid credentials create a cookie-backed session.
  test('login sets a one-day authentication cookie', async function loginTest() {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    User.findOne.mockResolvedValue(makeUser({ passwordHash }));

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'correct-password' });

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(response.headers['set-cookie'][0]).toContain('SameSite=Strict');
  });

  // Verify unknown emails and wrong passwords share one generic response.
  test('login does not reveal which credential was wrong', async function invalidLoginTest() {
    User.findOne.mockResolvedValue(null);
    const unknownEmailResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: 'wrong-password' });

    const passwordHash = await bcrypt.hash('correct-password', 4);
    User.findOne.mockResolvedValue(makeUser({ passwordHash }));
    const wrongPasswordResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrong-password' });

    expect(unknownEmailResponse.status).toBe(401);
    expect(unknownEmailResponse.body.message).toBe(wrongPasswordResponse.body.message);
  });

  // Verify the protected current-user endpoint omits password data.
  test('me returns the authenticated user without password data', async function currentUserTest() {
    User.findById.mockResolvedValue(makeUser({ passwordHash: 'never-return-this' }));
    const token = jwt.sign({ sub: 'user-test-id' }, process.env.JWT_SECRET, { expiresIn: '1d' });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'token=' + token);

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('test@example.com');
    expect(response.body.user.passwordHash).toBeUndefined();
  });
});

// Cover the city normalization utility independently of database state.
describe('City key normalization', function cityKeyTests() {
  // Check trimming, repeated whitespace, and case folding.
  test('trims, collapses whitespace, and lowercases city names', function normalizeCityTest() {
    expect(normalizeCityKey('  New   YORK\tCity  ')).toBe('new york city');
  });
});

// Exercise public discovery filtering and popularity ordering.
describe('Community discovery', function discoveryRouteTests() {
  // Check the route's public-only filter, ranking pipeline, and response order.
  test('hides private communities and orders public results by popularity', async function discoveryTest() {
    Community.aggregate.mockResolvedValue([{
      items: [
        { _id: 'popular-id', name: 'Alpha Group', visibility: 'public', popularity: 7 },
        { _id: 'new-id', name: 'Beta Group', visibility: 'public', popularity: 0 }
      ],
      total: [{ count: 2 }]
    }]);

    const response = await request(app)
      .get('/api/communities/discover')
      .query({ city: 'NEW York', search: 'group', page: 1, limit: 10 });

    const pipeline = Community.aggregate.mock.calls[0][0];
    expect(response.status).toBe(200);
    // Extract names from the returned ranked community list.
    function getCommunityName(community) {
      return community.name;
    }

    // Find the stage that defines popularity and name ordering.
    function isSortStage(stage) {
      return Boolean(stage.$sort);
    }

    expect(response.body.items.map(getCommunityName)).toEqual(['Alpha Group', 'Beta Group']);
    expect(pipeline[0].$match.visibility).toBe('public');
    expect(pipeline[0].$match.cityKey).toBe('new york');
    expect(pipeline.find(isSortStage).$sort).toEqual({ popularity: -1, name: 1 });
    expect(pipeline[1].$lookup.from).toBe('requests');
  });
});
