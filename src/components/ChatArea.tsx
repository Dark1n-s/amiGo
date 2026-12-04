import { useState, useRef, useEffect } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Send,
  User,
  RotateCcw,
  AlertCircle,
  Sparkles,
  Headset,
} from 'lucide-react';
import type { BotConfig, ChatMessage } from '../types/bot';
import {
  requestPublicManager,
  sendPublicMessage,
  sendStudioMessage,
} from '../services/geminiApi';
import type {
  ConversationMessage,
  ConversationStatus,
} from '../types/conversations';
import { getContrastTextColor } from '../utils/color';

interface ChatAreaProps {
  publicBotId?: string;
  publicSessionId?: string;
  studioBot?: BotConfig;
  personaName: string;
  welcomeMessage: string;
  messages: ChatMessage[];
  onUpdateMessages: (messages: ChatMessage[]) => void;
  compact?: boolean;
  chatStatus?: ConversationStatus;
  onChatStatusChange?: (status: ConversationStatus) => void;
  statusError?: string | null;
  footerContent?: ReactNode;
  accentColor?: string;
  accentTextColor?: string;
}

const QUICK_PROMPTS = [
  'Які у вас послуги та ціни?',
  "З'єднайте з живим менеджером",
  'Мій телефон +380991234567',
];

export function ChatArea({
  publicBotId,
  publicSessionId,
  studioBot,
  personaName,
  welcomeMessage,
  messages,
  onUpdateMessages,
  compact = false,
  chatStatus = 'bot',
  onChatStatusChange,
  statusError,
  footerContent,
  accentColor,
  accentTextColor,
}: ChatAreaProps) {
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRequestingManager, setIsRequestingManager] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const personaInitial = personaName.trim().charAt(0).toUpperCase() || 'A';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    setError(null);
    setInputValue('');
  }, [publicBotId, studioBot?.id]);

  const handleSendMessage = async (textToSend?: string) => {
    const cleanText = (textToSend ?? inputValue).trim();
    if (!cleanText || isLoading) return;

    setError(null);
    setInputValue('');

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: cleanText,
      timestamp: new Date().toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const updatedHistory = [...messages, userMessage];
    onUpdateMessages(updatedHistory);
    setIsLoading(true);

    try {
      let replyText = '';
      let replyId: string | undefined;
      let provider: ChatMessage['provider'];
      let isFallback = false;
      let fallbackReason: string | undefined;

      if (publicBotId && publicSessionId) {
        const result = await sendPublicMessage(
          publicBotId,
          publicSessionId,
          messages,
          cleanText,
          userMessage.id
        );
        replyText = result.reply;
        replyId = result.messageId;
        provider = result.provider;
        isFallback = result.isFallback === true;
        fallbackReason = result.fallbackReason;
        if (result.status) onChatStatusChange?.(result.status);
        if (
          result.silent ||
          result.humanActive ||
          result.status === 'human_active' ||
          !replyText.trim()
        ) {
          onChatStatusChange?.('human_active');
          return;
        }
      } else if (studioBot) {
        const result = await sendStudioMessage(studioBot, messages, cleanText);
        replyText = result.reply;
        provider = result.provider;
        isFallback = result.isFallback === true;
        fallbackReason = result.fallbackReason;
      } else {
        replyText = 'Помилка конфігурації чату.';
      }

      const modelMessage: ChatMessage = {
        id: replyId || crypto.randomUUID(),
        role: 'model',
        text: replyText,
        provider,
        isFallback,
        fallbackReason,
        timestamp: new Date().toLocaleTimeString('uk-UA', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      onUpdateMessages([...updatedHistory, modelMessage]);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Не вдалося отримати відповідь від ШІ.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestManager = async () => {
    if (!publicBotId || !publicSessionId || isRequestingManager) return;

    setError(null);
    setIsRequestingManager(true);
    try {
      const result = await requestPublicManager(publicBotId, publicSessionId);
      const managerMessages: ChatMessage[] = result.messages.map(
        (message: ConversationMessage) => ({
          id: message.id,
          role: message.role === 'user' ? 'user' : message.role === 'manager' ? 'manager' : 'model',
          text: message.text,
          timestamp: new Date(message.timestamp).toLocaleTimeString('uk-UA', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        })
      );
      onUpdateMessages(managerMessages);
      onChatStatusChange?.(result.status);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не вдалося викликати менеджера.'
      );
    } finally {
      setIsRequestingManager(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage();
  };

  const handleClearHistory = () => {
    setError(null);
    onUpdateMessages([]);
  };

  const horizontalPad = compact ? 'px-3' : 'px-3 sm:px-6';

  return (
    <div
      className={`chat-playground min-h-0 flex-1 ${
        publicBotId
          ? 'flex h-full w-full flex-col overflow-hidden'
          : 'grid grid-cols-1 gap-4 overflow-hidden p-4 xl:grid-cols-[minmax(0,1fr)_20rem]'
      }`}
    >
      <section
        className={`flex min-h-0 flex-col overflow-hidden ${
          publicBotId
            ? 'h-full w-full'
            : 'rounded-xl border border-[#E4E4E0] bg-white shadow-[0_2px_8px_rgba(20,20,19,0.035)]'
        }`}
      >
      <div className={`${horizontalPad} flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E0] py-3`}>
      <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-[#DCDCD6] bg-[#F1F0EC] px-2.5 py-1 text-xs text-[#52524E]">
          <span className="relative flex h-2 w-2">
            {chatStatus === 'bot' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#059669] opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                chatStatus === 'needs_human'
                  ? 'bg-amber-400'
                  : chatStatus === 'human_active'
                  ? 'bg-[#059669]'
                  : 'bg-[#059669]'
              }`}
            />
          </span>
          <span>
            {chatStatus === 'needs_human'
              ? 'Очікуємо на менеджера'
              : chatStatus === 'human_active'
              ? 'Менеджер у чаті'
              : (
                <>
                  Онлайн:                                     <strong className="truncate text-[#141413]">{personaName}</strong>
                </>
              )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {publicBotId && chatStatus === 'bot' && (
            <button
              type="button"
              onClick={handleRequestManager}
              disabled={isRequestingManager}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs text-[#5C5C58] transition-all hover:bg-[#EEF4FF] hover:text-[#2563EB] cursor-pointer disabled:opacity-50"
            >
              <Headset className="w-3.5 h-3.5" />
              <span>{isRequestingManager ? 'Викликаємо...' : 'Покликати менеджера'}</span>
            </button>
          )}
          {messages.length > 0 && !publicBotId && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs text-[#777772] transition-all hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Очистити чат</span>
            </button>
          )}
        </div>
      </div>

      {statusError && (
        <div className={`${horizontalPad} pt-2`}>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-950">
            {statusError}
          </div>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto ${horizontalPad} py-3 space-y-4`}>
        <div className="flex items-start gap-2.5 animate-message-in">
          <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] border border-[#D8E3F8] text-[#2857A7] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
            {personaInitial}
          </div>
          <div className="rounded-2xl rounded-tl-sm border border-[#E4E4E0] bg-[#F4F4F1] px-3.5 py-3 max-w-[85%] text-[#141413]">
            <div className="mb-1 text-xs font-semibold text-[#2563EB]">
              {personaName}
            </div>
            <p className="text-sm text-[#141413] whitespace-pre-wrap leading-relaxed">
              {welcomeMessage}
            </p>
          </div>
        </div>

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isManager = msg.role === 'manager';
          const accentText = accentTextColor || (accentColor ? getContrastTextColor(accentColor) : '');
          const userBubbleTextColor =
            isUser && publicBotId && accentColor
              ? accentText === '#12110f'
                ? '#0F172A'
                : '#F8FAFC'
              : '#F8FAFC';
          const userBubbleStyle =
            isUser && publicBotId && accentColor
              ? ({
                  '--bubble-surface': accentColor,
                  color: userBubbleTextColor,
                } as CSSProperties & { '--bubble-surface': string })
              : undefined;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 animate-message-in ${
                isUser ? 'flex-row-reverse' : ''
              }`}
            >
              {isUser ? (
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-[#F0EFEA] text-[#5C5C58]">
                  <User className="w-4 h-4" />
                </div>
              ) : isManager ? (
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-[#EEF4FF] border border-[#D8E3F8] text-[#2857A7]">
                  <Headset className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] border border-[#D8E3F8] text-[#2857A7] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {personaInitial}
                </div>
              )}

              <div
                className={`min-w-0 max-w-[86%] break-words rounded-2xl px-3.5 py-3 sm:max-w-[75%] ${
                  isUser
                    ? 'user-bubble-animated-border text-[#F8FAFC] rounded-tr-sm shadow-sm'
                    : isManager
                    ? 'bg-[#EEF4FF] border border-[#D8E3F8] text-[#141413] rounded-tl-sm'
                    : 'bg-[#F4F4F1] border border-[#E4E4E0] text-[#141413] rounded-tl-sm'
                }`}
                style={userBubbleStyle}
              >
                <div
                  className={`flex items-center justify-between gap-3 text-[11px] mb-1 ${
                    isUser
                      ? ''
                      : isManager
                      ? 'text-[#2563EB]'
                      : 'font-semibold text-[#2563EB]'
                  }`}
                  style={isUser ? { color: userBubbleTextColor, opacity: 0.8 } : undefined}
                >
                  <span>{isUser ? 'Ви' : isManager ? 'Менеджер' : personaName}</span>
                  {studioBot && !publicBotId && !isUser && !isManager && msg.isFallback && (
                    <span
                      title={msg.fallbackReason}
                      className="ml-auto rounded-full border border-[#F2D8A7] bg-[#FFF8E8] px-1.5 py-0.5 text-[9px] font-medium text-[#8A5A10]"
                    >
                      Fallback: Gemini
                    </span>
                  )}
                  <span
                    className={`font-normal ${isUser ? '' : 'text-[#8A8A84]'}`}
                    style={isUser ? { color: userBubbleTextColor, opacity: 0.72 } : undefined}
                  >
                    {msg.timestamp}
                  </span>
                </div>

                {isUser ? (
                  <p
                    className="text-sm text-[#F8FAFC] whitespace-pre-wrap leading-relaxed"
                    style={{ color: userBubbleTextColor }}
                  >
                    {msg.text}
                  </p>
                ) : (
                  <div className="text-sm leading-relaxed">
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => (
                          <p className="mb-2 last:mb-0">{children}</p>
                        ),
                        ul: ({ children }) => (
                          <ul className="list-disc pl-4 space-y-1 my-1.5 marker:text-[#2563EB]">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal pl-4 space-y-1 my-1.5 marker:text-[#2563EB]">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => (
                          <li className="leading-relaxed">{children}</li>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-semibold text-[#141413]">
                            {children}
                          </strong>
                        ),
                      }}
                    >
                      {msg.text}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && chatStatus !== 'human_active' && (
          <div className="flex items-start gap-2.5 animate-message-in">
            <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] border border-[#D8E3F8] text-[#2857A7] font-bold text-xs flex items-center justify-center shrink-0 animate-pulse">
              {personaInitial}
            </div>
            <div className="rounded-2xl rounded-tl-sm border border-[#D8E3F8] bg-[#EEF4FF] px-3.5 py-3 text-xs text-[#2857A7] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f3efe6] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#dfc296] animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#7fa885] animate-bounce [animation-delay:300ms]" />
              <span className="ml-1 font-medium">
                {personaName} друкує...
              </span>
            </div>
          </div>
        )}

        {publicBotId &&
          (chatStatus === 'needs_human' || chatStatus === 'human_active') && (
            <div className="animate-message-in rounded-xl border border-[#E4E4E0] bg-white/80 px-3 py-2 text-xs text-[#5C5C58]">
              Очікуємо відповідь менеджера...
            </div>
          )}

        {error && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-950 animate-message-in">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {!publicBotId && chatStatus === 'bot' && (
        <div className={`${horizontalPad} flex flex-nowrap gap-1.5 overflow-x-auto pb-2.5 sm:flex-wrap`}>
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              disabled={isLoading}
              className="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4E4E0] bg-white px-3 py-1.5 text-left text-xs text-[#5C5C58] shadow-sm transition-all hover:border-[#B9CCF6] hover:bg-[#F5F8FF] hover:text-[#2563EB] cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3 text-[#2563EB] shrink-0" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      )}

      {footerContent}

      <form
        onSubmit={handleFormSubmit}
        className={`mx-3 mb-3 mt-0 rounded-xl border border-[#E4E4E0] bg-white p-2 pl-3.5 sm:mx-4 ${
          compact ? 'mb-3' : ''
        } flex items-center gap-2 transition-all duration-200 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/10`}
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isLoading}
          placeholder={
            chatStatus === 'human_active'
              ? 'Напишіть менеджеру...'
              : chatStatus === 'needs_human'
              ? 'Менеджер скоро приєднається...'
              : `Запитайте у ${personaName}...`
          }
          className="flex-1 min-w-0 bg-transparent text-sm text-[#141413] placeholder:text-[#8A8A84] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isLoading}
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg p-0 ${
            publicBotId && accentColor
              ? 'hover:brightness-105 active:scale-95 disabled:bg-[#F0EFEA] disabled:text-[#8A8A84]'
              : 'bg-[#18181B] text-white hover:bg-[#27272A] active:scale-95 disabled:bg-[#F0EFEA] disabled:text-[#8A8A84]'
          } transition-all duration-200 cursor-pointer disabled:cursor-not-allowed shrink-0`}
          style={
            publicBotId && accentColor && inputValue.trim() && !isLoading
              ? {
                  backgroundColor: accentColor,
                  color: getContrastTextColor(accentColor),
                }
              : undefined
          }
        >
          <Send className="block h-4 w-4 shrink-0" />
        </button>
      </form>
      </section>
      {!publicBotId && (
        <aside className="hidden min-h-0 flex-col gap-3 xl:flex">
          <section className="rounded-xl border border-[#E4E4E0] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#141413]">Live session inspector</h2>
              <span className="rounded-full bg-[#ECFDF3] px-2 py-1 text-[9px] font-semibold text-[#17803D]">ACTIVE</span>
            </div>
            <div className="mt-4 rounded-lg bg-[#F7F7F5] p-3">
              <p className="text-[10px] uppercase tracking-wide text-[#8A8A84]">Routing</p>
              <p className="mt-1 text-xs font-semibold text-[#141413]">Groq Primary · Gemini Fallback</p>
              <p className="mt-1 break-all font-mono text-[9px] text-[#777772]">{studioBot?.model || 'llama-3.3-70b-versatile'}</p>
            </div>
            <div className="mt-3 rounded-lg bg-[#F7F7F5] p-3">
              <p className="text-[10px] uppercase tracking-wide text-[#8A8A84]">Стиль спілкування</p>
              <p className="mt-1 text-xs font-medium text-[#141413]">
                {studioBot?.tone === 'formal' ? 'Офіційно-діловий' : studioBot?.tone === 'concise' ? 'Максимально лаконічний' : 'Дружній та привітний'}
              </p>
            </div>
          </section>
          <section className="rounded-xl border border-[#E4E4E0] bg-white p-4">
            <h2 className="text-xs font-semibold text-[#141413]">Коли передати людині</h2>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-[#5C5C58]">
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#2563EB]" />Клієнт просить зв’язати з менеджером</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#2563EB]" />Потрібна індивідуальна консультація</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#2563EB]" />Зібрано контакт для зворотного зв’язку</li>
            </ul>
          </section>
          <a
            href={studioBot?.publishedId ? `/c/${encodeURIComponent(studioBot.publishedId)}` : undefined}
            target={studioBot?.publishedId ? '_blank' : undefined}
            rel={studioBot?.publishedId ? 'noreferrer' : undefined}
            aria-disabled={!studioBot?.publishedId}
            className={`mt-auto flex items-center justify-between rounded-xl border border-[#E4E4E0] bg-white p-4 text-xs font-semibold text-[#141413] transition-colors ${
              studioBot?.publishedId ? 'hover:border-[#B9CCF6] hover:bg-[#F5F8FF]' : 'cursor-not-allowed opacity-60'
            }`}
          >
            Тестувати публічний віджет
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
          </a>
        </aside>
      )}
    </div>
  );
}