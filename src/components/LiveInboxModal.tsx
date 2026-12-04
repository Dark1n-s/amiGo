import { useEffect, useState } from 'react';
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
  initialConversationId?: string;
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

function getVisitorContacts(value: string | null | undefined): string[] {
  return value
    ? value
        .split(',')
        .map((contact) => contact.trim())
        .filter(Boolean)
    : [];
}

export function LiveInboxModal({
  bots,
  conversations,
  error,
  initialConversationId,
  onClose,
  onConversationUpdate,
}: LiveInboxModalProps) {
  const [filter, setFilter] = useState<'all' | 'escalation' | 'contact'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialConversationId || null
  );
  const [reply, setReply] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedContactId, setCopiedContactId] = useState<string | null>(null);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedId(initialConversationId);
      setFilter('all');
    }
  }, [initialConversationId]);

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedId) ||
    (initialConversationId ? null : conversations[0]) ||
    null;
  const selectedVisitorContacts = getVisitorContacts(
    selectedConversation?.visitorContact
  );
  const filteredConversations = conversations.filter((conversation) => {
    if (filter === 'escalation') return conversation.status !== 'bot';
    if (filter === 'contact') return Boolean(conversation.visitorContact);
    return true;
  });

  const handleCopyContact = async (
    conversationId: string,
    contact: string
  ) => {
    setActionError(null);
    try {
      await navigator.clipboard.writeText(contact);
      setCopiedContactId(`${conversationId}:${contact}`);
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-2 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="live-inbox-title"
        onClick={(event) => event.stopPropagation()}
        className="inbox-modal flex h-[min(88dvh,820px)] w-[calc(100vw-1rem)] max-w-7xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E0] bg-white shadow-2xl animate-message-in sm:w-full"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E4E4E0] px-3 py-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#2857A7] border border-[#D8E3F8] flex items-center justify-center">
              <Headset className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="live-inbox-title"
                className="text-base font-semibold text-[#141413]"
              >
                Діалоги клієнтів
              </h2>
              <p className="text-xs text-[#777772]">
                Звернення з публічних чатів
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити діалоги"
            className="min-h-11 min-w-11 shrink-0 rounded-lg p-2 text-[#777772] hover:text-[#141413] hover:bg-[#F0EFEA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {(error || actionError) && (
          <div className="shrink-0 px-3 pt-3 sm:px-5">
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950">
              {actionError || error}
            </div>
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_240px]">
          <aside className={`${selectedId ? 'hidden lg:flex' : 'flex'} min-h-0 w-full flex-col border-[#E4E4E0] lg:w-80 lg:border-r`}>
            <div className="px-4 pb-2 pt-4 text-xs font-semibold text-[#141413]">
              Вхідні звернення <span className="font-mono text-[#777772]">({filteredConversations.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5 px-3 pb-3">
              {([
                ['all', 'Усі'],
                ['escalation', 'Ескалація'],
                ['contact', 'З контактом'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={`inline-flex min-h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === key
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#F0EFEA] text-[#5C5C58] hover:text-[#141413]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-2 space-y-1">
              {filteredConversations.length === 0 ? (
                <p className="px-3 py-6 text-sm text-[#8A8A84] text-center">
                  Поки що діалогів немає
                </p>
              ) : (
                filteredConversations.map((conversation) => {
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
                          ? 'bg-[#F5F8FF] border-[#D8E3F8]'
                          : 'bg-transparent border-transparent hover:bg-[#F7F7F5]'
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
                          <span className="text-sm font-semibold text-[#141413] truncate">
                            {conversation.visitor_label || 'Клієнт'}
                          </span>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              conversation.status === 'needs_human'
                                ? 'bg-rose-50 text-rose-900 border-rose-200'
                                : conversation.status === 'human_active'
                                ? 'bg-[#EEF4FF] text-[#2857A7] border-[#D8E3F8]'
                                : 'bg-[#F0EFEA] text-[#777772] border-[#E4E4E0]'
                            }`}
                          >
                            {getStatusLabel(conversation.status)}
                          </span>
                        </div>
                        <span className="block mt-1 text-[11px] text-[#8A8A84] truncate">
                          {bot?.botName || conversation.bot_id}
                        </span>
                        {conversation.escalation_reason && (
                          <span className="block mt-1.5 text-xs text-[#8A5A10] line-clamp-2">
                            {conversation.escalation_reason}
                          </span>
                        )}
                      </button>
                      {visitorContact && (
                        <div className="space-y-1 px-3 pb-3">
                          {getVisitorContacts(visitorContact).map((contact) => {
                            const copiedKey = `${conversation.id}:${contact}`;
                            return (
                              <div
                                key={copiedKey}
                                className="flex min-w-0 items-center gap-1"
                              >
                                <span className="min-w-0 flex-1 truncate rounded-full border border-[#D8E3F8] bg-[#EEF4FF] px-2 py-1 text-[10px] text-[#2857A7]">
                                  {contact}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyContact(
                                      conversation.id,
                                      contact
                                    )
                                  }
                                  aria-label={`Скопіювати контакт ${contact}`}
                                  title="Скопіювати контакт"
                                  className="shrink-0 rounded-md p-1.5 text-[#777772] transition-colors hover:bg-[#F0EFEA] hover:text-[#141413]"
                                >
                                  {copiedContactId === copiedKey ? (
                                    <Check className="h-3.5 w-3.5 text-[#2563EB]" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          <div className={`${selectedId ? 'flex' : 'hidden lg:flex'} min-h-0 flex-col bg-white`}>
            {selectedConversation ? (
              <>
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E4E4E0] px-3 py-3 sm:px-5">
                  <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="mb-2 inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-[#DCDCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#F1F0EC] lg:hidden"
                >
                  ← Усі діалоги
                </button>
                    <h3 className="text-sm font-semibold text-[#141413] truncate">
                      {selectedConversation.visitor_label || 'Клієнт'}
                    </h3>
                    <p className="text-xs text-[#777772]">
                      {getStatusLabel(selectedConversation.status)}
                      {selectedConversation.escalation_reason
                        ? ` · ${selectedConversation.escalation_reason}`
                        : ''}
                    </p>
                    {selectedVisitorContacts.length > 0 && (
                      <div className="mt-2 flex min-w-0 flex-wrap gap-1 rounded-lg bg-[#F1F0EC] p-2 lg:bg-transparent lg:p-0">
                        {selectedVisitorContacts.map((contact) => {
                          const copiedKey = `${selectedConversation.id}:${contact}`;
                          return (
                            <div
                              key={copiedKey}
                              className="flex min-w-0 items-center gap-1 rounded-full border border-[#D8E3F8] bg-[#EEF4FF] pl-2.5 pr-1 text-[10px] text-[#2857A7]"
                            >
                              <span className="max-w-[220px] truncate">{contact}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyContact(
                                    selectedConversation.id,
                                    contact
                                  )
                                }
                                aria-label={`Скопіювати контакт ${contact}`}
                                title="Скопіювати контакт"
                                className="shrink-0 rounded-md p-1 text-[#777772] transition-colors hover:bg-white hover:text-[#141413]"
                              >
                                {copiedContactId === copiedKey ? (
                                  <Check className="h-3.5 w-3.5 text-[#2563EB]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleRelease}
                    disabled={isSubmitting || selectedConversation.status === 'bot'}
                    className="min-h-11 shrink-0 whitespace-nowrap rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#F1F0EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Повернути боту
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto bg-[#FBFBF9] p-4 sm:p-5 space-y-3">
                  {selectedConversation.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[86%] break-words rounded-2xl px-3.5 py-2.5 border sm:max-w-[75%] ${
                          message.role === 'user'
                            ? 'user-bubble-animated-border bg-[#18181B] border-[#18181B] text-white'
                            : message.role === 'manager'
                            ? 'bg-[#EEF4FF] border-[#D8E3F8] text-[#141413]'
                            : 'bg-white border-[#E4E4E0] text-[#141413]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1 text-[10px]">
                          <span
                            className={
                              message.role === 'manager'
                                ? 'font-semibold text-[#2563EB]'
                                : message.role === 'user'
                                ? 'font-semibold text-white/70'
                                : 'font-semibold text-[#777772]'
                            }
                          >
                            {renderMessageLabel(message)}
                          </span>
                          {message.role === 'assistant' && message.isFallback && (
                            <span
                              title={message.fallbackReason}
                              className="rounded-full border border-[#F2D8A7] bg-[#FFF8E8] px-1.5 py-0.5 text-[9px] font-medium text-[#8A5A10]"
                            >
                              Fallback: Gemini
                            </span>
                          )}
                          <span className={message.role === 'user' ? 'text-white/60' : 'text-[#8A8A84]'}>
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
                  className="flex shrink-0 items-center gap-2 border-t border-[#E4E4E0] bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
                >
                  <input
                    type="text"
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    disabled={isSubmitting}
                    placeholder="Напишіть відповідь клієнту..."
                    className="flex-1 min-w-0 bg-white border border-[#E4E4E0] rounded-xl px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#8A8A84] focus:outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={!reply.trim() || isSubmitting}
                    aria-label="Надіслати відповідь"
                    className="min-h-11 min-w-11 rounded-xl bg-[#18181B] text-white hover:bg-[#27272A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-sm text-[#8A8A84]">
                Оберіть діалог, щоб переглянути листування
              </div>
            )}
          </div>
          <aside className="hidden min-h-0 flex-col gap-3 border-l border-[#E4E4E0] bg-[#FBFBF9] p-4 xl:flex">
            {selectedConversation ? (
              <>
                <div className="rounded-xl border border-[#E4E4E0] bg-white p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8A8A84]">Картка клієнта</p>
                  <h3 className="mt-2 text-sm font-semibold text-[#141413]">
                    {selectedConversation.visitor_label || 'Клієнт'}
                  </h3>
                  <div className="mt-4 border-t border-[#E4E4E0] pt-3">
                    <p className="text-[10px] text-[#8A8A84]">Контакт</p>
                    {selectedVisitorContacts.length > 0 ? (
                      <div className="mt-1 space-y-1">
                        {selectedVisitorContacts.map((contact) => {
                          const copiedKey = `${selectedConversation.id}:${contact}`;
                          return (
                            <div
                              key={copiedKey}
                              className="flex min-w-0 items-center gap-1"
                            >
                              <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#141413]">
                                {contact}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyContact(
                                    selectedConversation.id,
                                    contact
                                  )
                                }
                                aria-label={`Скопіювати контакт ${contact}`}
                                title="Скопіювати контакт"
                                className="shrink-0 rounded-md p-1.5 text-[#777772] hover:bg-[#F0EFEA] hover:text-[#2563EB]"
                              >
                                {copiedContactId === copiedKey ? (
                                  <Check className="h-3.5 w-3.5 text-[#2563EB]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-[#8A8A84]">Контакт не залишено</p>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E4E4E0] bg-white p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8A8A84]">Статус розмови</p>
                  <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    selectedConversation.status === 'needs_human'
                      ? 'bg-[#FFF2E5] text-[#B45309]'
                      : selectedConversation.status === 'human_active'
                      ? 'bg-[#EEF4FF] text-[#2857A7]'
                      : 'bg-[#F0EFEA] text-[#5C5C58]'
                  }`}>
                    {getStatusLabel(selectedConversation.status)}
                  </span>
                  {selectedConversation.escalation_reason && (
                    <p className="mt-3 text-xs leading-5 text-[#5C5C58]">{selectedConversation.escalation_reason}</p>
                  )}
                </div>
                <div className="rounded-xl border border-[#E4E4E0] bg-white p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8A8A84]">Дані розмови</p>
                  <dl className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#8A8A84]">Бот</dt>
                      <dd className="truncate text-right font-medium text-[#141413]">
                        {bots.find((bot) => (bot.publishedId || bot.id) === selectedConversation.bot_id)?.botName || selectedConversation.bot_id}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#8A8A84]">Повідомлень</dt>
                      <dd className="font-mono text-[#141413]">{selectedConversation.messages.length}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#8A8A84]">Оновлено</dt>
                      <dd className="font-mono text-[#141413]">
                        {new Date(selectedConversation.updated_at).toLocaleDateString('uk-UA')}
                      </dd>
                    </div>
                  </dl>
                </div>
              </>
            ) : (
              <p className="m-auto text-center text-xs leading-5 text-[#8A8A84]">Оберіть діалог, щоб побачити деталі клієнта.</p>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
