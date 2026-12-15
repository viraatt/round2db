import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Render a protected placeholder until the lending flow is implemented.
export default function Home() {
  const { user } = useAuth();
  const activeCommunity = user.activeCommunity;

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-campus-700">CampusShare</p>
        <h1 className="mt-2 text-3xl font-bold">Welcome, {user.name}</h1>
        {activeCommunity ? (
          <p className="mt-3 text-slate-600">Your active community is <strong>{activeCommunity.name}</strong>.</p>
        ) : (
          <p className="mt-3 text-slate-600">Choose or create a community to continue.</p>
        )}
        <p className="mt-5 text-sm text-slate-500">Browse items in your community or list something you can lend.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="inline-flex rounded-lg bg-campus-600 px-4 py-2 font-semibold text-white hover:bg-campus-700" to="/browse">
            Browse items
          </Link>
          <Link className="inline-flex rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50" to="/items/new">
            Add item
          </Link>
          <Link className="inline-flex rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50" to="/onboarding">
            Manage communities
          </Link>
        </div>
      </section>
    </main>
  );
}
