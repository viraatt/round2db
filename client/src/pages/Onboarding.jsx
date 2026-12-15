import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';

const INITIAL_COMMUNITY = {
  name: '',
  type: 'neighbourhood',
  city: '',
  area: '',
  description: '',
  visibility: 'public'
};

// Render city-based public discovery, joining, and community creation.
export default function Onboarding() {
  const { user, refreshUser } = useAuth();
  const [city, setCity] = useState(user.city || '');
  const [search, setSearch] = useState('');
  const [cities, setCities] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [inviteCode, setInviteCode] = useState('');
  const [communityForm, setCommunityForm] = useState({ ...INITIAL_COMMUNITY, city: user.city || '' });
  const [loading, setLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [discoveryVersion, setDiscoveryVersion] = useState(0);
  const [error, setError] = useState('');
  const [citiesError, setCitiesError] = useState('');
  const [message, setMessage] = useState('');
  const [inviteResult, setInviteResult] = useState('');

  // Load public-city suggestions for the city filter.
  useEffect(function loadPublicCities() {
    // Fetch distinct public city labels and report failures in the page.
    async function fetchCities() {
      setCitiesLoading(true);
      try {
        const response = await api.get('/communities/cities');
        setCities(response.data.cities);
        setCitiesError('');
      } catch (requestError) {
        setCitiesError(errorMessage(requestError, 'Could not load city suggestions'));
      } finally {
        setCitiesLoading(false);
      }
    }

    fetchCities();
  }, []);

  // Reload discovery results whenever the city or search term changes.
  useEffect(function loadCommunitiesForCity() {
    let active = true;

    // Fetch the current city's ranked public communities.
    async function fetchCommunities() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/communities/discover', { params: { city, search } });
        if (active) {
          setCommunities(response.data.items);
        }
      } catch (requestError) {
        if (active) {
          setError(errorMessage(requestError, 'Could not load communities'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (city.trim()) {
      fetchCommunities();
    } else {
      setCommunities([]);
      setLoading(false);
      setError('Enter a city to discover public communities.');
    }

    // Ignore results from requests that finish after their filter changed.
    return function cancelStaleDiscovery() {
      active = false;
    };
  }, [city, search, discoveryVersion]);

  // Update a community creation field.
  function handleCommunityChange(event) {
    const fieldName = event.target.name;
    const fieldValue = event.target.value;
    // Apply the changed input to the latest community form state.
    function updateCommunityForm(current) {
      return { ...current, [fieldName]: fieldValue };
    }

    setCommunityForm(updateCommunityForm);
  }

  // Update the city discovery filter.
  function handleCityChange(event) {
    setCity(event.target.value);
  }

  // Update the community-name discovery filter.
  function handleSearchChange(event) {
    setSearch(event.target.value);
  }

  // Update the private invite-code field.
  function handleInviteCodeChange(event) {
    setInviteCode(event.target.value);
  }

  // Render one city option for the discovery datalist.
  function renderCityOption(cityName) {
    return <option key={cityName} value={cityName} />;
  }

  // Render one ranked public community and its membership action.
  function renderCommunity(community) {
    const communityId = community._id || community.id;
    // Compare IDs without depending on whether a populated value is an object.
    function isCurrentMember(member) {
      return String(member._id || member.id) === String(communityId);
    }

    const isMember = user.communities.some(isCurrentMember);
    return (
      <article className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center" key={communityId}>
        <div>
          <h3 className="font-semibold">{community.name}</h3>
          <p className="text-sm text-slate-600">{community.type} | {community.area}, {community.city}</p>
          {community.description && <p className="mt-1 text-sm text-slate-600">{community.description}</p>}
          <p className="mt-2 text-xs font-medium text-campus-700">{community.popularity} recent borrowing requests</p>
        </div>
        <button
          className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          data-community-id={communityId}
          disabled={isMember}
          onClick={handleJoinClick}
          type="button"
        >
          {isMember ? 'Joined' : 'Join'}
        </button>
      </article>
    );
  }

  // Join the public community selected by a rendered discovery card.
  function handleJoinClick(event) {
    handleJoin(event.currentTarget.dataset.communityId);
  }

  // Join a public community and refresh the user's memberships.
  async function handleJoin(communityId) {
    setError('');
    setMessage('');
    try {
      await api.post('/communities/join', { communityId });
      await refreshUser();
      setMessage('You joined the community.');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not join this community'));
    }
  }

  // Join a private community using its invite code.
  async function handleInviteJoin(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setInviteResult('');
    try {
      await api.post('/communities/join', { inviteCode });
      await refreshUser();
      setInviteCode('');
      setMessage('You joined the private community.');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not join with that invite code'));
    }
  }

  // Create a community, join it, and display a private invite code when issued.
  async function handleCreateCommunity(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setInviteResult('');
    try {
      const response = await api.post('/communities', communityForm);
      await refreshUser();
      setMessage('Community created and selected as active.');
      if (response.data.community.inviteCode) {
        setInviteResult(response.data.community.inviteCode);
      }
      setCommunityForm({ ...INITIAL_COMMUNITY, city: user.city || '' });
      if (response.data.community.visibility === 'public') {
        setCity(response.data.community.city);
        setDiscoveryVersion(discoveryVersion + 1);
      }
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not create this community'));
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-campus-700">Onboarding</p>
        <h1 className="mt-2 text-3xl font-bold">Find your community</h1>
        <p className="mt-2 text-slate-600">Public communities are grouped by city and ranked by recent borrowing activity.</p>
      </section>

      {message && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {inviteResult && <p className="rounded-lg bg-campus-50 p-3 text-sm text-campus-700">Save this private invite code: <strong>{inviteResult}</strong></p>}

      <section className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-semibold">Discover public communities</h2>
            {citiesLoading && <p className="mt-3 text-sm text-slate-600">Loading city suggestions...</p>}
            {citiesError && <p className="mt-3 text-sm text-red-700">{citiesError}</p>}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                City
                <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" list="community-cities" onChange={handleCityChange} value={city} />
                <datalist id="community-cities">
                  {cities.map(renderCityOption)}
                </datalist>
              </label>
              <label className="text-sm font-medium">
                Search
                <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" onChange={handleSearchChange} placeholder="Community name" value={search} />
              </label>
            </div>
            {loading && <p className="mt-4 text-sm text-slate-600">Loading communities...</p>}
            {!loading && !error && communities.length === 0 && <p className="mt-4 text-sm text-slate-600">No public communities found for this city.</p>}
            <div className="mt-4 space-y-3">
              {communities.map(renderCommunity)}
            </div>
          </div>

          <form className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={handleInviteJoin}>
            <h2 className="text-xl font-semibold">Join a private community</h2>
            <p className="mt-1 text-sm text-slate-600">Private communities are not listed in discovery.</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="private-invite-code">Invite code</label>
              <input className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2" id="private-invite-code" onChange={handleInviteCodeChange} placeholder="Invite code" required value={inviteCode} />
              <button className="rounded-lg border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50" type="submit">Join by code</button>
            </div>
          </form>
        </div>

        <form className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={handleCreateCommunity}>
          <div>
            <h2 className="text-xl font-semibold">Create a community</h2>
            <p className="mt-1 text-sm text-slate-600">You will be added as a member and it will become active.</p>
          </div>
          <label className="block text-sm font-medium">
            Name
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="name" onChange={handleCommunityChange} required value={communityForm.name} />
          </label>
          <label className="block text-sm font-medium">
            Type
            <select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="type" onChange={handleCommunityChange} value={communityForm.type}>
              <option value="college">College</option>
              <option value="neighbourhood">Neighbourhood</option>
              <option value="society">Society</option>
              <option value="workplace">Workplace</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            City
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="city" onChange={handleCommunityChange} required value={communityForm.city} />
          </label>
          <label className="block text-sm font-medium">
            Area
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="area" onChange={handleCommunityChange} required value={communityForm.area} />
          </label>
          <label className="block text-sm font-medium">
            Description
            <textarea className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="description" onChange={handleCommunityChange} rows="3" value={communityForm.description} />
          </label>
          <label className="block text-sm font-medium">
            Visibility
            <select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="visibility" onChange={handleCommunityChange} value={communityForm.visibility}>
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </label>
          <button className="w-full rounded-lg bg-campus-600 px-4 py-3 font-semibold text-white hover:bg-campus-700" type="submit">Create community</button>
        </form>
      </section>
    </main>
  );
}
