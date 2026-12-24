import { useState } from 'react';
import Navbar from '../components/Navbar.jsx';

export default function EditorPage() {
  const [content, setContent] = useState('Write your story here...');

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Editor</h1>
          <button className="rounded bg-brand-600 px-4 py-2 text-white">Generate</button>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="h-[70vh] w-full rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-100 outline-none"
        />
      </main>
    </div>
  );
}
