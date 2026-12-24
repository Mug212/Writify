import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { api } from '../services/api';
import { useAppStore } from '../store/appStore';

export default function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = useAppStore((state) => state.token);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Changes whenever another document is opened, so late responses are ignored
  const session = useRef(0);
  // Id just assigned by the first save; its content is already on screen
  const createdId = useRef(null);

  useEffect(() => {
    if (id && id === createdId.current) {
      return;
    }
    createdId.current = null;
    const current = ++session.current;

    setTitle('');
    setContent('');
    setError('');
    setStatus('');
    setSaving(false);
    setGenerating(false);
    setReady(!id);

    if (id) {
      api
        .request(`/documents/${id}`, 'GET', null, token)
        .then((doc) => {
          if (current !== session.current) return;
          setTitle(doc.title);
          setContent(doc.content);
          setReady(true);
        })
        .catch((err) => {
          if (current === session.current) setError(err.message);
        });
    }
  }, [id, token]);

  useEffect(
    () => () => {
      session.current += 1;
    },
    []
  );

  const handleSave = async () => {
    const current = session.current;
    setError('');
    setStatus('');
    setSaving(true);
    try {
      const body = { title: title.trim() || 'Untitled', content };
      const doc = await api.request(id ? `/documents/${id}` : '/documents', id ? 'PUT' : 'POST', body, token);
      if (current !== session.current) return;
      setTitle((prev) => prev.trim() || doc.title);
      // Stay quiet if the user kept typing while the save was in progress
      setStatus((prev) => prev || 'Saved');
      if (!id) {
        createdId.current = doc._id;
        navigate(`/editor/${doc._id}`, { replace: true });
      }
    } catch (err) {
      if (current === session.current) setError(err.message);
    } finally {
      if (current === session.current) setSaving(false);
    }
  };

  const handleGenerate = async () => {
    const current = session.current;
    setError('');
    setGenerating(true);
    try {
      const data = await api.request('/ai/generate', 'POST', { prompt: content }, token);
      if (current !== session.current) return;
      // Append so the user's own text is never overwritten
      setContent((prev) => `${prev.trimEnd()}\n\n${data.content}`);
      setStatus('Unsaved changes');
    } catch (err) {
      if (current === session.current) setError(err.message);
    } finally {
      if (current === session.current) setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setStatus('Unsaved changes');
            }}
            disabled={!ready}
            placeholder="Untitled"
            aria-label="Document title"
            className="min-w-0 flex-1 bg-transparent text-2xl font-bold text-white outline-none placeholder:text-slate-500"
          />
          <span role="status" className="text-sm text-slate-400">{status}</span>
          <button
            onClick={handleSave}
            disabled={!ready || saving}
            className="rounded border border-slate-700 px-4 py-2 text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={handleGenerate}
            disabled={!ready || generating || !content.trim()}
            className="rounded bg-brand-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate'}
          </button>
        </div>
        {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}

        <textarea
          value={content}
          placeholder={ready || error ? 'Write your story here...' : 'Loading...'}
          aria-label="Document content"
          onChange={(e) => {
            setContent(e.target.value);
            setStatus('Unsaved changes');
          }}
          disabled={!ready}
          className="h-[70vh] w-full rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-100 outline-none"
        />
      </main>
    </div>
  );
}
