import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

export function Navbar() {
  const { user, isGuest, logout, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-bold text-emerald-900">
          Shatoronj (শতরঞ্জ)
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          <Link to="/" className="text-stone-700 hover:text-emerald-800">
            Home
          </Link>
          <Link to="/play/local" className="text-stone-700 hover:text-emerald-800">
            Play Local
          </Link>

          {user ? (
            <>
              <Link to="/account" className="font-medium text-emerald-800 hover:underline">
                {user.username}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-stone-300 px-3 py-1 text-stone-700 hover:bg-stone-100"
              >
                Log out
              </button>
            </>
          ) : isGuest ? (
            <>
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                Guest (Casual)
              </span>
              <Link to="/login" className="font-medium text-emerald-800 hover:underline">
                Log in
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearSession();
                  navigate('/login');
                }}
                className="text-stone-500 hover:text-stone-800"
              >
                Exit guest
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-stone-700 hover:text-emerald-800">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-emerald-800 px-3 py-1.5 font-medium text-white hover:bg-emerald-900"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
