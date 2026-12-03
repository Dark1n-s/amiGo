import { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Clock,
  MessageCircle,
  Sparkles,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type { ChatMessage, PublicBotProfile } from '../types/bot';
import {
  fetchPublicBotProfile,
  fetchPublicConversation,
  savePublicVisitorContact,
} from '../services/geminiApi';
import { isEmbedMode } from '../utils/shareLink';
import { ChatArea } from './ChatArea';
import { AppBackground } from './AppBackground';
import type {
  ConversationMessage,
  ConversationStatus,
} from '../types/conversations';

interface PublicChatPageProps {
  botId: string;
  onSwitchToStudio: () => void;
}

function getVisitorSessionId(botId: string): string {
  const storageKey = `amigo_visitor_session_${botId}`;
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing) return existing;

    const sessionId = crypto.randomUUID();
    localStorage.setItem(storageKey, sessionId);
    return sessionId;
  } catch {
    return crypto.randomUUID();
  }
}

function toChatMessages(messages: ConversationMessage[]): ChatMessage[] {
  return messages.map((message) => ({
    id: message.id,
    role:
      message.role === 'user'
        ? 'user'
        : message.role === 'manager'
        ? 'manager'
        : 'model',
    text: message.text,
    timestamp: new Date(message.timestamp).toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    provider: message.provider,
    isFallback: message.isFallback,
    fallbackReason: message.fallbackReason,
  }));
}

export function PublicChatPage({
  botId,
  onSwitchToStudio,
}: PublicChatPageProps) {
  const [profile, setProfile] = useState<PublicBotProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chatStatus, setChatStatus] = useState<ConversationStatus>('bot');
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [visitorContact, setVisitorContact] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [conversationError, setConversationError] = useState<string | null>(
    null
  );
  const visitorSessionId = useMemo(() => getVisitorSessionId(botId), [botId]);
  const embed = isEmbedMode();
  const accentColor = profile?.widgetConfig?.accentColor || '#dfc296';
  const logoUrl = profile?.widgetConfig?.logoUrl?.trim() || '';

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setLoadError(null);

    const cleanBotId = botId.trim();
    if (!cleanBotId) {
      setLoadError('Не вказано ID бота.');
      setIsLoading(false);
      return () => {
        isMounted = false;
      };
    }

    fetchPublicBotProfile(cleanBotId)
      .then((data) => {
        if (isMounted) {
          setProfile(data);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setLoadError(
            err instanceof Error ? err.message : 'Консультанта не знайдено.'
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [botId]);

  useEffect(() => {
    if (!profile) return;

    let isMounted = true;
    let isSyncing = false;
    const syncConversation = async () => {
      if (isSyncing) return;
      isSyncing = true;
      try {
        const result = await fetchPublicConversation(
          profile.id,
          visitorSessionId
        );
        if (isMounted) {
          const syncedMessages = toChatMessages(result.messages);
          setMessages((previous) =>
            previous.length === syncedMessages.length &&
            previous.every(
              (message, index) =>
                message.id === syncedMessages[index].id &&
                message.role === syncedMessages[index].role &&
                message.text === syncedMessages[index].text
            )
              ? previous
              : syncedMessages
          );
          setChatStatus(result.status);
          setVisitorContact(result.visitorContact);
          setConversationError(null);
        }
      } catch (err) {
        if (isMounted) {
          setConversationError(
            err instanceof Error
              ? err.message
              : 'Не вдалося оновити стан розмови.'
          );
        }
      } finally {
        isSyncing = false;
      }
    };

    void syncConversation();
    const intervalId =
      chatStatus === 'bot'
        ? undefined
        : window.setInterval(() => void syncConversation(), 3000);

    return () => {
      isMounted = false;
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [profile, visitorSessionId, chatStatus]);

  const handleSaveContact = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const contact = contactInput.trim();
    if (!profile || !contact || isSavingContact) return;

    setContactError(null);
    setIsSavingContact(true);
    try {
      const savedContact = await savePublicVisitorContact(
        profile.id,
        visitorSessionId,
        contact
      );
      setVisitorContact(savedContact);
      setContactInput('');
    } catch (err) {
      setContactError(
        err instanceof Error
          ? err.message
          : 'Не вдалося передати контакт менеджеру.'
      );
    } finally {
      setIsSavingContact(false);
    }
  };

  if (isLoading) {
    return (
      <div className="relative h-screen bg-[#090908] text-[#f3efe6] flex items-center justify-center">
        <AppBackground variant="studio" />
        <div className="relative z-10 flex items-center gap-3 text-sm text-[#dfc296]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Підключення консультанта...</span>
        </div>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="relative h-screen bg-[#090908] text-[#f3efe6] flex items-center justify-center p-5">
        <AppBackground variant="studio" />
        <div className="relative z-10 max-w-md w-full glass-card rounded-3xl p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 text-rose-400 border border-rose-400/25 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-[#f7f4ee]">
            Портал недоступний
          </h1>
          <p className="text-xs text-stone-400 leading-relaxed">
            {loadError || 'Посилання недійсне або консультанта було видалено.'}
          </p>
          {!embed && (
            <button
              type="button"
              onClick={onSwitchToStudio}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#ebd4b0] to-[#c7a36e] text-[#12110f] font-bold text-xs cursor-pointer"
            >
              Перейти на головну amiGo
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen bg-[#090908] text-[#f3efe6] flex flex-col overflow-hidden selection:bg-[#dfc296]/30 selection:text-[#f7f4ee]">
      <AppBackground variant="studio" />

      <header
        className={`relative z-10 border-b border-white/10 bg-[#0d0c0b]/90 backdrop-blur-xl ${
          embed ? 'px-4 py-3' : 'px-6 py-3.5'
        } shrink-0`}
        style={{ borderBottomColor: `${accentColor}40` }}
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white/[0.04]"
              style={{ borderColor: `${accentColor}66`, color: accentColor }}
            >
              {logoUrl && failedLogoUrl !== logoUrl ? (
                <img
                  src={logoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={() => setFailedLogoUrl(logoUrl)}
                />
              ) : (
                <MessageCircle className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-[#f7f4ee] truncate">
                  {profile.companyName || profile.botName}
                </h1>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: `${accentColor}1f`,
                    borderColor: `${accentColor}40`,
                    color: accentColor,
                  }}
                >
                  {profile.assistantPersonaName}
                </span>
              </div>
              {!embed && (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-400">
                  {profile.industry && (
                    <span className="flex items-center gap-1 truncate">
                      <Building2
                        className="h-3.5 w-3.5"
                        style={{ color: accentColor }}
                      />
                      {profile.industry}
                    </span>
                  )}
                  {profile.workingHours && (
                    <span className="hidden items-center gap-1 truncate md:flex">
                      <Clock className="h-3.5 w-3.5 text-[#98b89c]" />
                      {profile.workingHours}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {!embed && (
            <button
              type="button"
              onClick={onSwitchToStudio}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-stone-300 hover:text-white border border-white/10 transition-all shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#dfc296]" />
              <span className="hidden sm:inline">Створено в amiGo</span>
              <span className="sm:hidden">amiGo</span>
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 overflow-hidden flex flex-col">
        <ChatArea
          publicBotId={profile.id}
          publicSessionId={visitorSessionId}
          personaName={profile.assistantPersonaName}
          welcomeMessage={profile.welcomeMessage}
          messages={messages}
          onUpdateMessages={setMessages}
          compact={embed}
          chatStatus={chatStatus}
          onChatStatusChange={setChatStatus}
          statusError={conversationError}
          accentColor={accentColor}
          footerContent={
            chatStatus === 'needs_human' || chatStatus === 'human_active' ? (
              <div
                className={`${
                  embed ? 'mx-3.5 mb-2' : 'mx-6 mb-2'
                } rounded-xl border border-[#7fa885]/25 bg-[#7fa885]/[0.08] p-3`}
              >
                {visitorContact ? (
                  <p className="text-xs text-[#b8d2bb]">
                    Контакт передано менеджеру:{' '}
                    <span className="font-semibold">{visitorContact}</span>
                  </p>
                ) : (
                  <form onSubmit={handleSaveContact} className="space-y-2">
                    <label
                      htmlFor="visitor-contact"
                      className="block text-xs leading-relaxed text-stone-300"
                    >
                      Залиште контакт, щоб менеджер міг зв’язатися з вами, якщо
                      ви закриєте сторінку
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="visitor-contact"
                        type="text"
                        value={contactInput}
                        onChange={(event) => setContactInput(event.target.value)}
                        maxLength={120}
                        disabled={isSavingContact}
                        placeholder="Телефон, @telegram або email"
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0e0d0c] px-3 py-2 text-xs text-[#f7f4ee] placeholder:text-stone-500 focus:border-[#7fa885]/50 focus:outline-none disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={!contactInput.trim() || isSavingContact}
                        className="shrink-0 rounded-lg bg-[#7fa885] px-3 py-2 text-xs font-semibold text-[#111713] transition-colors hover:bg-[#91b497] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isSavingContact ? 'Надсилання...' : 'Надіслати'}
                      </button>
                    </div>
                    {contactError && (
                      <p role="alert" className="text-xs text-rose-200">
                        {contactError}
                      </p>
                    )}
                  </form>
                )}
              </div>
            ) : null
          }
        />
      </main>
    </div>
  );
}