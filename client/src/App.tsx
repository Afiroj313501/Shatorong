import { useEffect, useState } from 'react';
import type { HealthResponse } from '@shatoronj/shared';

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then(setHealth)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Shatoronj (শতরঞ্জ)</h1>
      {health && (
        <p>
          Server: {health.status} ({health.timestamp})
        </p>
      )}
      {error && <p>Server unreachable: {error}</p>}
    </main>
  );
}
