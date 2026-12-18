import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  avatarUrl: string | null;
  rating: number;
  rd: number;
}

interface LeaderboardResponse {
  category: string;
  page: number;
  totalPages: number;
  entries: LeaderboardEntry[];
}

const CATEGORIES = ['bullet', 'blitz', 'rapid', 'puzzle'] as const;

export function LeaderboardPage() {
  const { t } = useTranslation();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('blitz');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeaderboardResponse | null>(null);

  useEffect(() => {
    fetch(`/api/leaderboard?category=${category}&page=${page}&limit=20`)
      .then((res) => res.json() as Promise<LeaderboardResponse>)
      .then(setData)
      .catch(() => setData(null));
  }, [category, page]);

  return (
    <section className="surface-card mx-auto max-w-3xl space-y-5 rounded-xl border p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('leaderboard.title')}</h1>
        <div className="flex gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`rounded-md border px-3 py-1 text-xs font-semibold capitalize transition ${
                category === cat
                  ? 'border-emerald-800 bg-emerald-800 text-white'
                  : 'border-stone-300 hover:bg-stone-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {!data || data.entries.length === 0 ? (
        <p className="py-6 text-center text-sm opacity-70">{t('leaderboard.empty')}</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase opacity-70">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">{t('auth.usernameLabel')}</th>
                  <th className="py-2 text-right">{t('leaderboard.rating')}</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((entry) => (
                  <tr key={entry.userId} className="border-b border-stone-200/50">
                    <td className="py-2 pr-3 font-mono text-xs">{entry.rank}</td>
                    <td className="py-2 pr-3">
                      <Link
                        to={`/profile/${entry.userId}`}
                        className="font-medium hover:underline"
                        style={{ color: 'var(--brand-primary)' }}
                      >
                        {entry.username}
                      </Link>
                    </td>
                    <td className="py-2 text-right font-mono font-semibold">{entry.rating}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border px-3 py-1 disabled:opacity-40"
            >
              {t('board.previousMove')}
            </button>
            <span>
              {page} / {data.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border px-3 py-1 disabled:opacity-40"
            >
              {t('board.nextMove')}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
