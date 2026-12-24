import Navbar from '../components/Navbar.jsx';

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="mb-4 text-3xl font-bold">Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-slate-400">Documents</p>
            <p className="mt-2 text-3xl font-bold">12</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-slate-400">Drafts</p>
            <p className="mt-2 text-3xl font-bold">5</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-slate-400">AI Assist</p>
            <p className="mt-2 text-3xl font-bold">On</p>
          </div>
        </div>
      </main>
    </div>
  );
}
