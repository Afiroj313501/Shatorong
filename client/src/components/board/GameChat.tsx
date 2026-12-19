import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChatMessageEvent } from '@shatoronj/shared';

interface GameChatProps {
  messages: ChatMessageEvent[];
  onSend: (body: string) => void;
}

export function GameChat({ messages, onSend }: GameChatProps) {
  const { t } = useTranslation();
  const [muted, setMuted] = useState(false);
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || muted) return;
    onSend(trimmed);
    setDraft('');
  };

  return (
    <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide opacity-75">
          {t('chat.title')}
        </span>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="rounded border px-2 py-0.5 text-[11px] font-medium hover:opacity-80"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {muted ? t('chat.unmute') : t('chat.mute')}
        </button>
      </div>

      {muted ? (
        <p className="py-3 text-center text-xs opacity-60">{t('chat.mutedNotice')}</p>
      ) : (
        <>
          <div className="max-h-32 space-y-1 overflow-y-auto rounded border border-stone-200/70 bg-stone-500/5 p-2 text-xs">
            {messages.length === 0 ? (
              <p className="py-2 text-center opacity-50">{t('chat.empty')}</p>
            ) : (
              messages.map((m, idx) => (
                <div key={`${m.createdAt}-${idx}`} className="break-words">
                  <span className="font-semibold">{m.senderName}: </span>
                  <span>{m.body}</span>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSubmit} className="flex gap-1.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={300}
              placeholder={t('chat.placeholder')}
              className="w-full rounded border border-stone-300 px-2.5 py-1 text-xs focus:border-emerald-700 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded bg-emerald-800 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-900"
            >
              {t('chat.send')}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
