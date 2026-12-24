import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { api, getAccount } from '../services/api';
import { useAppStore } from '../store/appStore';

export default function DashboardPage() {
  const token = useAppStore((state) => state.token);
  const [documents, setDocuments] = useState(null);
  const [credits, setCredits] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .request('/documents', 'GET', null, token)
      .then((data) => active && setDocuments(data))
      .catch((err) => active && setError(err.message));
    getAccount(token)
      .then(({ user }) => active && setCredits(user.credits))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [token]);

  const drafts = documents?.filter((doc) => doc.status === 'draft');

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="mb-4 text-3xl font-bold">Dashboard</h1>
        {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-slate-400">Documents</p>
            <p className="mt-2 text-3xl font-bold">{documents?.length ?? '–'}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-slate-400">Drafts</p>
            <p className="mt-2 text-3xl font-bold">{drafts?.length ?? '–'}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-slate-400">Credits</p>
            <p className="mt-2 text-3xl font-bold">{credits ?? '–'}</p>
          </div>
        </div>

        <div className="mb-4 mt-10 flex items-center justify-between">
          <h2 className="text-xl font-bold">Your documents</h2>
          <Link to="/editor" className="rounded bg-brand-600 px-4 py-2 text-white">New document</Link>
        </div>
        {documents?.length === 0 && <p className="text-slate-400">No documents yet.</p>}
        <ul className="space-y-2">
          {documents?.map((doc) => (
            <li key={doc._id}>
              <Link
                to={`/editor/${doc._id}`}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-slate-600"
              >
                <span className="min-w-0 truncate">{doc.title}</span>
                <span className="shrink-0 text-sm text-slate-400">{new Date(doc.updatedAt).toLocaleString()}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
