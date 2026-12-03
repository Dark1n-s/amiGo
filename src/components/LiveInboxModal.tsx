import { useState } from 'react';
import { Check, Copy, Headset, Send, X } from 'lucide-react';
import type { BotConfig } from '../types/bot';
import type {
  ConversationMessage,
  ConversationRecord,
} from '../types/conversations';
import { postManagerConversationAction } from '../services/geminiApi';

interface LiveInboxModalProps {
  bots: BotConfig[];
  conversations: ConversationRecord[];
  error: string | null;
  onClose: () => void;
  onConversationUpdate: (conversation: ConversationRecord) => void;
}

function getStatusLabel(status: ConversationRecord['status']): string {
  if (status === 'needs_human') return 'Потрібна людина';
  if (status === 'human_active') return 'Менеджер у чаті';
  return 'Бот';
}

function getTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderMessageLabel(message: ConversationMessage): string {
  if (message.role === 'manager') return 'Менеджер';
  if (message.role === 'user') return 'Клієнт';
  return 'Бот';
}

export function LiveInboxModal({
  bots,
  conversations,
  error,
  onClose,
  onConversationUpdate,
}: LiveInboxModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    conversations[0]?.id || null
  );
  const [reply, setReply] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedContactId, setCopiedContactId] = useState<string | null>(null);

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedId) ||
    conversations[0] ||
    null;
  const selectedVisitorContact = selectedConversation?.visitorContact;

  const handleCopyContact = async (
    conversationId: string,
    contact: string
  ) => {
    setActionError(null);
    try {
      await navigator.clipboard.writeText(contact);
      setCopiedContactId(conversationId);
    } catch {
      setActionError('Не вдалося скопіювати контакт.');
    }
  };

  const handleReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedConversation || !reply.trim() || isSubmitting) return;

    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await postManagerConversationAction(
        selectedConversation.id,
        'reply',
        reply
      );
      onConversationUpdate(updated);
      setReply('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Не вдалося надіслати відповідь.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRelease = async () => {
    if (!selectedConversation || isSubmitting) return;

    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await postManagerConversationAction(
        selectedConversation.id,
        'release'
      );
      onConversationUpdate(updated);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Не вдалося повернути діалог боту.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="live-inbox-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-6xl h-[min(90vh,760px)] glass-card rounded-3xl overflow-hidden flex flex-col animate-message-in"
      >
        <header className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25 flex items-center justify-center">
              <Headset className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="live-inbox-title"
                className="text-base font-bold text-[#f7f4ee]"
              >
                Діалоги клієнтів
              </h2>
              <p className="text-xs text-stone-400">
                Звернення з публічних чатів
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити діалоги"
            className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {(error || actionError) && (
          <div className="shrink-0 px-5 pt-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-200">
              {actionError || error}
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-[minmax(150px,35%)_minmax(0,1fr)] md:grid-rows-1 md:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="min-h-0 border-b md:border-b-0 md:border-r border-white/10 flex flex-col">
            <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">
              Усі діалоги ({conversations.length})
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-2 space-y-1">
              {conversations.length === 0 ? (
                <p className="px-3 py-6 text-sm text-stone-500 text-center">
                  Поки що діалогів немає
                </p>
              ) : (
                conversations.map((conversation) => {
                  const bot = bots.find(
                    (item) =>
                      (item.publishedId || item.id) === conversation.bot_id
                  );
                  const isSelected =
                    conversation.id === selectedConversation?.id;
                  const visitorContact = conversation.visitorContact;
                  return (
                    <div
                      key={conversation.id}
                      className={`rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-[#dfc296]/10 border-[#dfc296]/25'
                          : 'bg-transparent border-transparent hover:bg-white/[0.04]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(conversation.id);
                          setReply('');
                          setActionError(null);
                        }}
                        className="w-full text-left p-3 rounded-xl cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-[#f7f4ee] truncate">
                            {conversation.visitor_label || 'Клієнт'}
                          </span>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              conversation.status === 'needs_human'
                                ? 'bg-rose-500/15 text-rose-200 border-rose-400/25'
                                : conversation.status === 'human_active'
                                ? 'bg-[#7fa885]/15 text-[#b8d2bb] border-[#7fa885]/25'
                                : 'bg-white/5 text-stone-400 border-white/10'
                            }`}
                          >
                            {getStatusLabel(conversation.status)}
                          </span>
                        </div>
                        <span className="block mt-1 text-[11px] text-stone-500 truncate">
                          {bot?.botName || conversation.bot_id}
                        </span>
                        {conversation.escalation_reason && (
                          <span className="block mt-1.5 text-xs text-amber-200/80 line-clamp-2">
                            {conversation.escalation_reason}
                          </span>
                        )}
                      </button>
                      {visitorContact && (
                        <div className="flex items-center gap-1 px-3 pb-3">
                          <span className="min-w-0 flex-1 truncate rounded-full border border-[#7fa885]/25 bg-[#7fa885]/10 px-2 py-1 text-[10px] text-[#b8d2bb]">
                            {conversation.visitorContact}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyContact(
                                conversation.id,
                                visitorContact
                              )
                            }
                            aria-label="Скопіювати контакт клієнта"
                            title="Скопіювати контакт"
                            className="rounded-md p-1.5 text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
                          >
                            {copiedContactId === conversation.id ? (
                              <Check className="h-3.5 w-3.5 text-[#98b89c]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          <div className="min-h-0 flex flex-col">
            {selectedConversation ? (
              <>
                <div className="shrink-0 px-5 py-3 border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#f7f4ee] truncate">
                      {selectedConversation.visitor_label || 'Клієнт'}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {getStatusLabel(selectedConversation.status)}
                      {selectedConversation.escalation_reason
                        ? ` · ${selectedConversation.escalation_reason}`
                        : ''}
                    </p>
                    {selectedVisitorContact && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="max-w-[220px] truncate rounded-full border border-[#7fa885]/25 bg-[#7fa885]/10 px-2.5 py-1 text-[10px] text-[#b8d2bb]">
                          Контакт: {selectedVisitorContact}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyContact(
                              selectedConversation.id,
                              selectedVisitorContact
                            )
                          }
                          aria-label="Скопіювати контакт клієнта"
                          title="Скопіювати контакт"
                          className="rounded-md p-1.5 text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {copiedContactId === selectedConversation.id ? (
                            <Check className="h-3.5 w-3.5 text-[#98b89c]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleRelease}
                    disabled={isSubmitting || selectedConversation.status === 'bot'}
                    className="shrink-0 px-3 py-2 rounded-lg text-xs font-semibold text-stone-200 bg-white/8 hover:bg-white/15 border border-white/10 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Повернути боту
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
                  {selectedConversation.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 border ${
                          message.role === 'user'
                            ? 'bg-[#dfc296]/10 border-[#dfc296]/25 text-stone-100'
                            : message.role === 'manager'
                            ? 'bg-[#7fa885]/10 border-[#7fa885]/30 text-stone-100'
                            : 'bg-white/[0.04] border-white/10 text-stone-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1 text-[10px]">
                          <span
                            className={
                              message.role === 'manager'
                                ? 'font-semibold text-[#98b89c]'
                                : message.role === 'user'
                                ? 'font-semibold text-[#dfc296]'
                                : 'font-semibold text-stone-400'
                            }
                          >
                            {renderMessageLabel(message)}
                          </span>
                          {message.role === 'assistant' && message.isFallback && (
                            <span
                              title={message.fallbackReason}
                              className="rounded-full border border-amber-300/20 bg-amber-300/[0.08] px-1.5 py-0.5 text-[9px] font-medium text-amber-200/80"
                            >
                              Fallback: Gemini
                            </span>
                          )}
                          <span className="text-stone-500">
                            {getTimestamp(message.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                          {message.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleReply}
                  className="shrink-0 p-3 sm:p-4 border-t border-white/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    disabled={isSubmitting}
                    placeholder="Напишіть відповідь клієнту..."
                    className="flex-1 min-w-0 bg-[#0e0d0c] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#f7f4ee] placeholder:text-stone-500 focus:outline-none focus:border-[#7fa885]/40"
                  />
                  <button
                    type="submit"
                    disabled={!reply.trim() || isSubmitting}
                    aria-label="Надіслати відповідь"
                    className="p-2.5 rounded-xl bg-[#7fa885] hover:bg-[#91b497] text-[#111713] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-sm text-stone-500">
                Оберіть діалог, щоб переглянути листування
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
