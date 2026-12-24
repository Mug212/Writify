import { Link } from 'react-router-dom';
import { useAppStore } from '../store/appStore';

export default function Navbar() {
  const { user, logout } = useAppStore();

  return (
    <nav className="flex items-center justify-between bg-slate-900 px-6 py-4 shadow-md">
      <Link to="/dashboard" className="text-xl font-bold text-white">Writify</Link>

      <div className="flex items-center gap-4 text-sm text-slate-300">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/editor">Editor</Link>
        <Link to="/summarize">Summarize</Link>
        {user ? (
          <button onClick={() => logout()} className="rounded bg-red-500 px-3 py-2 text-white">
            Logout
          </button>
        ) : (
          <Link to="/login" className="rounded bg-brand-600 px-3 py-2 text-white">
            Login
          </Link>
        )}
      </div>
    </nav>
  );
}
