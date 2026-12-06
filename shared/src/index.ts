export const APP_SLUG = 'shatoronj' as const;

export interface HealthResponse {
  status: 'ok';
  service: string;
  db: 'connected' | 'unavailable';
  timestamp: string;
}
