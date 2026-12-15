import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';

// Render login and establish the authenticated client context.
export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { acceptUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Update one login field without changing the others.
  function handleChange(event) {
    const fieldName = event.target.name;
    const fieldValue = event.target.value;
    // Apply the changed input to the latest form state.
    function updateForm(current) {
      return { ...current, [fieldName]: fieldValue };
    }

    setForm(updateForm);
  }

  // Authenticate and open the onboarding discovery page.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/auth/login', form);
      acceptUser(response.data.user);
      navigate('/onboarding');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not log in'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-campus-700">Welcome back</p>
        <h1 className="mt-2 text-3xl font-bold">Log in</h1>
        {location.state?.message && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{location.state.message}</p>}
        {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium">
            Email
            <input autoComplete="email" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="email" onChange={handleChange} required type="email" value={form.email} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input autoComplete="current-password" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" name="password" onChange={handleChange} required type="password" value={form.password} />
          </label>
          <button className="w-full rounded-lg bg-campus-600 px-4 py-3 font-semibold text-white hover:bg-campus-700 disabled:opacity-60" disabled={loading} type="submit">
            {loading ? 'Logging in...' : 'Log in'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">
          New to CampusShare? <Link className="font-semibold text-campus-700" to="/register">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
