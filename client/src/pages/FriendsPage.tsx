import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';

interface FriendUser {
  id: string;
  username: string;
  avatarUrl: string | null;
}

interface FriendsResponse {
  friends: FriendUser[];
  incoming: FriendUser[];
  outgoing: FriendUser[];
}

export function FriendsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState<FriendsResponse | null>(null);
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadFriends = async () => {
    const res = await apiFetch('/api/friends');
    if (res.ok) {
      setData((await res.json()) as FriendsResponse);
    }
  };

  useEffect(() => {
    void loadFriends();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const res = await apiFetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      setError(err.error || t('auth.requestFailed'));
      return;
    }
    setUsername('');
    setNotice(t('friends.requestSent'));
    await loadFriends();
  };

  const handleRespond = async (friendId: string, accept: boolean) => {
    await apiFetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ friendId, accept }),
    });
    await loadFriends();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="surface-card space-y-4 rounded-xl border p-6">
        <h1 className="text-2xl font-bold">{t('friends.title')}</h1>

        {error && <p className="rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}
        {notice && <p className="rounded bg-emerald-50 p-2 text-xs text-emerald-900">{notice}</p>}

        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t('friends.addPlaceholder')}
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            {t('friends.addButton')}
          </button>
        </form>
      </section>

      {data && data.incoming.length > 0 && (
        <section className="surface-card space-y-3 rounded-xl border p-6">
          <h2 className="text-base font-semibold">{t('friends.incoming')}</h2>
          <ul className="space-y-2 text-sm">
            {data.incoming.map((u) => (
              <li key={u.id} className="flex items-center justify-between">
                <Link to={`/profile/${u.id}`} className="font-medium hover:underline">
                  {u.username}
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleRespond(u.id, true)}
                    className="rounded bg-emerald-800 px-3 py-1 text-xs font-medium text-white"
                  >
                    {t('online.accept')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRespond(u.id, false)}
                    className="rounded border px-3 py-1 text-xs"
                  >
                    {t('online.decline')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="surface-card space-y-3 rounded-xl border p-6">
        <h2 className="text-base font-semibold">{t('friends.listTitle')}</h2>
        {!data || data.friends.length === 0 ? (
          <p className="text-sm opacity-70">{t('friends.empty')}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {data.friends.map((f) => (
              <li key={f.id} className="flex items-center justify-between">
                <Link to={`/profile/${f.id}`} className="font-medium hover:underline">
                  {f.username}
                </Link>
                <button
                  type="button"
                  onClick={() => navigate('/play/online')}
                  className="rounded border border-emerald-700 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
                >
                  {t('friends.challenge')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
