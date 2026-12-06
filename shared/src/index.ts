export const APP_SLUG = 'shatoronj' as const;

export interface HealthResponse {
  status: 'ok';
  service: string;
  timestamp: string;
}
