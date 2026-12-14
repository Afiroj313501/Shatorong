import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '../store/useAuthStore';

const GUEST_ID_KEY = 'shatoronj_guest_id';

export function getOrCreateGuestId(): string {
  let id = localStorage.getItem(GUEST_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(GUEST_ID_KEY, id);
  }
  return id;
}

export function useSocket(): { socket: Socket | null; connected: boolean; playerId: string } {
  const { user, accessToken } = useAuthStore();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  const guestId = getOrCreateGuestId();
  const playerId = user ? user.id : `guest:${guestId}`;

  useEffect(() => {
    const s = io({
      path: '/socket.io',
      auth: accessToken ? { token: accessToken } : { guestId, guestName: 'Guest' },
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    setSocket(s);

    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [accessToken, guestId]);

  return { socket, connected, playerId };
}
