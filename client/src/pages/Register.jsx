import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';

// Render signup fields and the public-city datalist.
export default function Register() {
  const [cities, setCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', city: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Load public-city suggestions when the signup form opens.
  useEffect(function loadCities() {
    // Fetch city labels for the signup datalist and expose errors to the form.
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

  // Update one signup field without changing the others.
  function handleChange(event) {
    const fieldName = event.target.name;
    const fieldValue = event.target.value;
    // Apply the changed input to the latest form state.
    function updateForm(current) {
      return { ...current, [fieldName]: fieldValue };
    }

    setForm(updateForm);
  }

  // Render one city option for the signup datalist.
  function renderCityOption(city) {
    return <option key={city} value={city} />;
  }

  // Register the user and send them to login after successful signup.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      navigate('/login', { state: { message: 'Account created. Log in to discover communities.' } });
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not create your account'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-campus-700">Get started</p>
        <h1 className="mt-2 text-3xl font-bold">Create your account</h1>
        <p className="mt-2 text-slate-600">Join a community to lend and borrow useful things.</p>
        {citiesLoading && <p className="mt-4 text-sm text-slate-600">Loading city suggestions...</p>}
        {citiesError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{citiesError}</p>}
        {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium">
            Name
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="name" onChange={handleChange} required value={form.name} />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input autoComplete="email" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="email" onChange={handleChange} required type="email" value={form.email} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input autoComplete="new-password" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="password" onChange={handleChange} required type="password" value={form.password} />
          </label>
          <label className="block text-sm font-medium">
            City
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" list="signup-cities" name="city" onChange={handleChange} required value={form.city} />
            <datalist id="signup-cities">
              {cities.map(renderCityOption)}
            </datalist>
          </label>
          <button className="w-full rounded-lg bg-campus-600 px-4 py-3 font-semibold text-white hover:bg-campus-700 disabled:opacity-60" disabled={loading} type="submit">
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">
          Already a member? <Link className="font-semibold text-campus-700" to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
