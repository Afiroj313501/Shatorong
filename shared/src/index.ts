export * from './chessReasons.js';
export * from './profanity.js';
export * from './socketEvents.js';
export * from './timeControls.js';

export const APP_SLUG = 'shatoronj' as const;

export type LanguageCode = 'en' | 'bn';

export interface HealthResponse {
  status: 'ok';
  service: string;
  db: 'connected' | 'unavailable';
  timestamp: string;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  preferredLanguage: LanguageCode;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}
