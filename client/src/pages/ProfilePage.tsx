import { useEffect, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';

interface RatingRow {
  category: string;
  rating: number;
  rd: number;
}

interface RecentGame {
  id: string;
  whiteId: string | null;
  blackId: string | null;
  timeControl: string;
  rated: boolean;
  result: string | null;
  terminationReason: string | null;
  startedAt: string;
  white: { id: string; username: string } | null;
  black: { id: string; username: string } | null;
}

interface ProfileResponse {
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    createdAt: string;
    ratings: RatingRow[];
  };
  stats: {
    wins: number;
    losses: number;
    draws: number;
    total: number;
  };
  recentGames: RecentGame[];
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id?: string }>();
  const currentUser = useAuthStore((s) => s.user);
  const targetId = id || currentUser?.id;

  const [data, setData] = useState<ProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!targetId) return;
    setError(null);
    fetch(`/api/users/${targetId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(t('profile.notFound'));
        return (await res.json()) as ProfileResponse;
      })
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [targetId, t]);

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150_000) {
      setError(t('profile.avatarTooLarge'));
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/users/me/avatar', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatarUrl: String(reader.result || '') }),
        });
        if (res.ok && data) {
          const updated = (await res.json()) as { user: { avatarUrl: string | null } };
          setData({ ...data, user: { ...data.user, avatarUrl: updated.user.avatarUrl } });
        }
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (!targetId) {
    return (
      <section className="surface-card mx-auto max-w-lg rounded-xl border p-8 text-center">
        <p className="text-sm">{t('profile.signInPrompt')}</p>
        <Link
          to="/login"
          className="mt-3 inline-block text-sm font-medium text-emerald-800 underline"
        >
          {t('nav.login')}
        </Link>
      </section>
    );
  }

  if (error) {
    return (
      <section className="surface-card mx-auto max-w-lg rounded-xl border p-8 text-center text-sm text-red-700">
        {error}
      </section>
    );
  }

  if (!data) {
    return (
      <section className="surface-card mx-auto max-w-lg rounded-xl border p-8 text-center text-sm opacity-70">
        {t('auth.loadingProfile')}
      </section>
    );
  }

  const isOwnProfile = currentUser?.id === data.user.id;
  const maxRating = Math.max(1500, ...data.user.ratings.map((r) => r.rating));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-xl border p-6">
        <div className="flex items-center gap-4">
          {data.user.avatarUrl ? (
            <img
              src={data.user.avatarUrl}
              alt={data.user.username}
              className="h-16 w-16 rounded-full border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-800 text-2xl font-bold text-white">
              {data.user.username[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">{data.user.username}</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('profile.memberSince', {
                date: new Date(data.user.createdAt).toLocaleDateString(),
              })}
            </p>
          </div>
        </div>

        {isOwnProfile && (
          <label className="cursor-pointer rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-100">
            {uploading ? t('auth.updating') : t('profile.uploadAvatar')}
            <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </label>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface-card space-y-4 rounded-xl border p-6">
          <h2 className="text-lg font-semibold">{t('profile.ratingsTitle')}</h2>
          <div className="grid grid-cols-2 gap-3">
            {data.user.ratings.map((r) => (
              <div
                key={r.category}
                className="rounded-lg border p-3"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-muted)' }}
              >
                <div className="text-xs uppercase opacity-75">{r.category}</div>
                <div className="text-xl font-bold">{Math.round(r.rating)}</div>
                <div className="text-[11px] opacity-65">RD ±{Math.round(r.rd)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 pt-2">
            <div className="text-xs font-medium opacity-75">{t('profile.ratingGraph')}</div>
            <svg viewBox="0 0 320 90" className="h-24 w-full rounded bg-stone-500/10 p-2">
              {data.user.ratings.map((r, i) => {
                const barH = Math.max(12, Math.round((r.rating / maxRating) * 60));
                const x = 22 + i * 76;
                return (
                  <g key={r.category}>
                    <rect x={x} y={70 - barH} width="42" height={barH} rx="4" fill="#134e4a" />
                    <text x={x + 21} y="84" textAnchor="middle" fontSize="9" fill="currentColor">
                      {r.category}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <section className="surface-card space-y-4 rounded-xl border p-6">
          <h2 className="text-lg font-semibold">{t('profile.statsTitle')}</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-emerald-50 p-3 text-emerald-950">
              <div className="text-xl font-bold">{data.stats.wins}</div>
              <div className="text-xs">{t('profile.wins')}</div>
            </div>
            <div className="rounded-lg bg-stone-100 p-3 text-stone-900">
              <div className="text-xl font-bold">{data.stats.draws}</div>
              <div className="text-xs">{t('profile.draws')}</div>
            </div>
            <div className="rounded-lg bg-red-50 p-3 text-red-900">
              <div className="text-xl font-bold">{data.stats.losses}</div>
              <div className="text-xs">{t('profile.losses')}</div>
            </div>
          </div>

          <h3 className="pt-2 text-sm font-semibold">{t('profile.recentGames')}</h3>
          {data.recentGames.length === 0 ? (
            <p className="text-xs opacity-70">{t('profile.noGamesYet')}</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {data.recentGames.slice(0, 8).map((g) => (
                <li
                  key={g.id}
                  className="flex items-center justify-between rounded border px-3 py-1.5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span>
                    {g.white?.username ?? 'Guest'} vs {g.black?.username ?? 'Guest'} (
                    {g.timeControl})
                  </span>
                  <span className="font-mono font-semibold">{g.result}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
