import { useState, useRef, useEffect } from 'react';
import type { ReactNode } from 'react';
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
}

const QUICK_PROMPTS = [
  'Розкажи, які послуги надає ваша компанія?',
  'Скільки коштує розробка та які терміни?',
  'Як з вами можна зв’язатися та який графік роботи?',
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
        if (result.silent) return;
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

  const horizontalPad = compact ? 'px-3.5' : 'px-6';

  return (
    <div className="flex-1 flex flex-col h-full max-w-4xl w-full mx-auto overflow-hidden">
      <div className={`${horizontalPad} pt-3 pb-1.5 flex items-center justify-between gap-2`}>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs text-stone-300">
          <span className="relative flex h-2 w-2">
            {chatStatus === 'bot' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7fa885] opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                chatStatus === 'needs_human'
                  ? 'bg-amber-400'
                  : chatStatus === 'human_active'
                  ? 'bg-[#7fa885]'
                  : 'bg-[#7fa885]'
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
                  Онлайн: <strong className="text-[#f7f4ee]">{personaName}</strong>
                </>
              )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {publicBotId && chatStatus === 'bot' && (
            <button
              type="button"
              onClick={handleRequestManager}
              disabled={isRequestingManager}
              className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-[#dfc296] px-2 py-1 rounded-lg hover:bg-[#dfc296]/10 transition-all cursor-pointer disabled:opacity-50"
            >
              <Headset className="w-3.5 h-3.5" />
              <span>{isRequestingManager ? 'Викликаємо...' : 'Покликати менеджера'}</span>
            </button>
          )}
          {messages.length > 0 && !publicBotId && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-rose-400 px-2 py-1 rounded-lg hover:bg-rose-500/10 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Очистити</span>
            </button>
          )}
        </div>
      </div>

      {statusError && (
        <div className={`${horizontalPad} pt-2`}>
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-200">
            {statusError}
          </div>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto ${horizontalPad} py-3 space-y-4`}>
        <div className="flex items-start gap-2.5 animate-message-in">
          <div className="w-8 h-8 rounded-xl bg-[#181714] border border-[#dfc296]/40 text-[#dfc296] font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-black/40">
            {personaInitial}
          </div>
          <div className="glass-card rounded-2xl rounded-tl-sm px-3.5 py-3 max-w-[85%]">
            <div className="text-xs font-semibold bg-gradient-to-r from-[#f3efe6] to-[#dfc296] bg-clip-text text-transparent mb-1">
              {personaName}
            </div>
            <p className="text-sm text-stone-200 whitespace-pre-wrap leading-relaxed">
              {welcomeMessage}
            </p>
          </div>
        </div>

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isManager = msg.role === 'manager';

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 animate-message-in ${
                isUser ? 'flex-row-reverse' : ''
              }`}
            >
              {isUser ? (
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-stone-900 border border-white/10 text-[#f3efe6]">
                  <User className="w-4 h-4" />
                </div>
              ) : isManager ? (
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-[#7fa885]/15 border border-[#7fa885]/35 text-[#98b89c]">
                  <Headset className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-[#181714] border border-[#dfc296]/40 text-[#dfc296] font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-black/40">
                  {personaInitial}
                </div>
              )}

              <div
                className={`rounded-2xl px-3.5 py-3 max-w-[85%] ${
                  isUser
                    ? 'bg-gradient-to-br from-[#3d3427] via-[#2f281e] to-[#241f17] text-[#f7f4ee] rounded-tr-sm shadow-xl shadow-black/40 border border-[#dfc296]/30'
                    : isManager
                    ? 'bg-[#7fa885]/10 border border-[#7fa885]/30 text-stone-100 rounded-tl-sm'
                    : 'glass-card text-stone-200 rounded-tl-sm'
                }`}
                style={
                  isUser && publicBotId && accentColor
                    ? {
                        backgroundColor: accentColor,
                        borderColor: accentColor,
                        color: getContrastTextColor(accentColor),
                      }
                    : undefined
                }
              >
                <div
                  className={`flex items-center justify-between gap-3 text-[11px] mb-1 ${
                    isUser
                      ? 'text-[#dfc296]'
                      : isManager
                      ? 'text-[#98b89c]'
                      : 'font-semibold bg-gradient-to-r from-[#f3efe6] to-[#dfc296] bg-clip-text text-transparent'
                  }`}
                >
                  <span>{isUser ? 'Ви' : isManager ? 'Менеджер' : personaName}</span>
                  {studioBot && !publicBotId && !isUser && !isManager && msg.isFallback && (
                    <span
                      title={msg.fallbackReason}
                      className="ml-auto rounded-full border border-amber-300/20 bg-amber-300/[0.08] px-1.5 py-0.5 text-[9px] font-medium text-amber-200/80"
                    >
                      Fallback: Gemini
                    </span>
                  )}
                  <span className="text-stone-400/80 font-normal">
                    {msg.timestamp}
                  </span>
                </div>

                {isUser ? (
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">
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
                          <ul className="list-disc pl-4 space-y-1 my-1.5 marker:text-[#dfc296]">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal pl-4 space-y-1 my-1.5 marker:text-[#dfc296]">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => (
                          <li className="leading-relaxed">{children}</li>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-semibold text-[#f7f4ee]">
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
            <div className="w-8 h-8 rounded-xl bg-[#181714] border border-[#dfc296]/40 text-[#dfc296] font-extrabold text-xs flex items-center justify-center shrink-0 animate-pulse">
              {personaInitial}
            </div>
            <div className="glass-card border-[#dfc296]/30 rounded-2xl rounded-tl-sm px-3.5 py-3 text-xs text-[#dfc296] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f3efe6] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#dfc296] animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#7fa885] animate-bounce [animation-delay:300ms]" />
              <span className="ml-1 font-medium">
                {personaName} друкує...
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/15 backdrop-blur-md border border-rose-500/30 flex items-start gap-2 text-xs text-rose-200 animate-message-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {messages.length === 0 && chatStatus === 'bot' && (
        <div className={`${horizontalPad} pb-2.5 flex flex-wrap gap-1.5`}>
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              disabled={isLoading}
              className="flex items-center gap-1.5 text-xs bg-white/[0.04] hover:bg-[#dfc296]/15 text-stone-300 hover:text-white border border-white/10 hover:border-[#dfc296]/40 px-3 py-1.5 rounded-full shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-50 text-left"
            >
              <Sparkles className="w-3 h-3 text-[#dfc296] shrink-0" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      )}

      {footerContent}

      <form
        onSubmit={handleFormSubmit}
        className={`p-2 pl-3.5 ${
          compact ? 'mx-3.5 mb-3.5' : 'mx-6 mb-5'
        } glass-card focus-within:border-[#dfc296]/50 rounded-2xl flex items-center gap-2 transition-all duration-200`}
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
          className="flex-1 min-w-0 bg-transparent text-sm text-[#f7f4ee] placeholder-stone-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isLoading}
          className={`p-2 rounded-xl ${
            publicBotId && accentColor
              ? 'hover:brightness-105 active:scale-95 disabled:bg-stone-800 disabled:text-stone-600'
              : 'bg-gradient-to-r from-[#ebd4b0] to-[#c7a36e] hover:brightness-105 active:scale-95 disabled:from-stone-800 disabled:to-stone-800 disabled:text-stone-600'
          } shadow-md shadow-[#dfc296]/15 disabled:shadow-none transition-all duration-200 cursor-pointer disabled:cursor-not-allowed shrink-0`}
          style={
            publicBotId && accentColor && inputValue.trim() && !isLoading
              ? {
                  backgroundColor: accentColor,
                  color: getContrastTextColor(accentColor),
                }
              : undefined
          }
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}