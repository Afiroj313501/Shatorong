import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

export function HomePage() {
  const { user, isGuest, continueAsGuest } = useAuthStore();

  return (
    <section className="mx-auto max-w-2xl space-y-6 rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-emerald-950">Shatoronj (শতরঞ্জ)</h1>
        <p className="text-stone-600">Learn. Play. Win.</p>
      </div>

      <div>
        <Link
          to="/play/local"
          className="inline-block rounded-md bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
        >
          Play Local Two-Player
        </Link>
      </div>

      {user ? (
        <div className="space-y-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-950">
          <p>
            Signed in as <strong>{user.username}</strong> ({user.email}).
          </p>
          <Link
            to="/account"
            className="inline-block rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-900"
          >
            View Account
          </Link>
        </div>
      ) : isGuest ? (
        <div className="space-y-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-950">
          <p>
            Playing in Guest mode (casual play only). Create an account to save ratings and
            progress.
          </p>
          <div className="flex gap-3">
            <Link
              to="/register"
              className="rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-900"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              className="rounded-md border border-stone-300 bg-white px-4 py-2 font-medium text-stone-800 hover:bg-stone-50"
            >
              Log in
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link
            to="/login"
            className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            Log in
          </Link>
          <Link
            to="/register"
            className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            Register
          </Link>
          <button
            type="button"
            onClick={continueAsGuest}
            className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
          >
            Continue as Guest
          </button>
        </div>
      )}
    </section>
  );
}
