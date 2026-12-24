import { useEffect, useState, type FormEvent } from 'react';
import Navbar from '../components/Navbar.jsx';
import { getAccount, summarizeText } from '../services/api';
import { useAppStore } from '../store/appStore';

// Display only; the server enforces the limit
const MAX_TEXT_LENGTH = 10_000;

export default function SummarizePage() {
  const token = useAppStore((state) => state.token);
  const [text, setText] = useState('');
  const [summary, setSummary] = useState('');
  const [credits, setCredits] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    getAccount(token)
      .then(({ user }) => active && setCredits(user.credits))
      .catch((err: Error) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSummary('');
    setLoading(true);
    try {
      const result = await summarizeText({ text }, token);
      setSummary(result.summary);
      setCredits(result.credits);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Summarize</h1>
          <p className="text-sm text-slate-400">
            Credits: <span data-testid="credits" className="font-bold text-white">{credits ?? '–'}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Paste the text you want to summarize..."
            aria-label="Text to summarize"
            className="h-[40vh] w-full rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-100 outline-none focus:border-slate-600"
          />
          <div className="mt-3 flex items-center justify-between gap-4">
            <span className={`text-sm ${text.length > MAX_TEXT_LENGTH ? 'text-red-400' : 'text-slate-400'}`}>
              {text.length.toLocaleString()} / {MAX_TEXT_LENGTH.toLocaleString()} characters
            </span>
            <button
              type="submit"
              disabled={loading}
              className="rounded bg-brand-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {loading ? 'Summarizing...' : 'Summarize (1 credit)'}
            </button>
          </div>
        </form>

        {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}

        {summary && (
          <section aria-label="Summary" className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="mb-2 font-bold">Summary</h2>
            <p className="whitespace-pre-wrap text-slate-200">{summary}</p>
          </section>
        )}
      </main>
    </div>
  );
}
