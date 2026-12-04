import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  Building2,
  Briefcase,
  HelpCircle,
  ShieldAlert,
  AlertTriangle,
  Plus,
  Trash2,
  Copy,
  Check,
  Download,
  Upload,
  FileJson,
  MessageCircle,
  Sparkles,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  BotConfig,
  ServiceItem,
  FaqItem,
  WidgetConfig,
} from '../types/bot';
import { getContrastTextColor } from '../utils/color';
import {
  DEFAULT_ASSISTANT_PERSONA_NAME,
  DEFAULT_BOT_NAME,
  DEFAULT_WELCOME_MESSAGE,
} from '../data/defaultBot';
import { generateKnowledgeBaseFromText } from '../services/geminiApi';
import type { TelegramConnectionInfo } from '../services/geminiApi';

const WIDGET_COLOR_PRESETS = [
  '#dfc296',
  '#38bdf8',
  '#34d399',
  '#fb7185',
  '#a78bfa',
];

interface BotEditorProps {
  bot: BotConfig;
  onUpdateBot: (updatedBot: BotConfig) => void;
  onRefreshTelegram: (botId: string) => Promise<TelegramConnectionInfo>;
  onSaveTelegram: (updatedBot: BotConfig) => Promise<void>;
}

export function BotEditor({
  bot,
  onUpdateBot,
  onRefreshTelegram,
  onSaveTelegram,
}: BotEditorProps) {
  const [copied, setCopied] = useState(false);
  const [sectionFilter, setSectionFilter] = useState<
    'all' | 'persona' | 'knowledge' | 'branding' | 'telegram-json'
  >('all');
  const [previewChatOpen, setPreviewChatOpen] = useState(true);
  const [importError, setImportError] = useState<string | null>(null);
  const [failedPreviewLogo, setFailedPreviewLogo] = useState<string | null>(
    null
  );
  const [isAiImportOpen, setIsAiImportOpen] = useState(false);
  const [aiImportText, setAiImportText] = useState('');
  const [isGeneratingKnowledgeBase, setIsGeneratingKnowledgeBase] =
    useState(false);
  const [aiImportError, setAiImportError] = useState<string | null>(null);
  const [aiImportSuccess, setAiImportSuccess] = useState(false);
  const [telegramActionError, setTelegramActionError] = useState<string | null>(
    null
  );
  const [isRefreshingTelegram, setIsRefreshingTelegram] = useState(false);
  const [isDisconnectingTelegram, setIsDisconnectingTelegram] = useState(false);
  const [telegramConnection, setTelegramConnection] =
    useState<TelegramConnectionInfo | null>(null);
  const [isManualChatIdOpen, setIsManualChatIdOpen] = useState(false);
  const [manualTelegramChatId, setManualTelegramChatId] = useState(
    bot.telegramChatId || ''
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedAccentColor = bot.widgetConfig?.accentColor || '';
  const widgetConfig: WidgetConfig = {
    accentColor: /^#[\da-f]{6}$/i.test(savedAccentColor)
      ? savedAccentColor
      : '#dfc296',
    position:
      bot.widgetConfig?.position === 'bottom-left'
        ? 'bottom-left'
        : 'bottom-right',
    launcherGreeting:
      bot.widgetConfig?.launcherGreeting ?? 'Маєте питання? Підкажу за 10 сек',
    logoUrl: bot.widgetConfig?.logoUrl || '',
  };
  const previewLogoUrl = (widgetConfig.logoUrl || '').trim();
  const isTelegramConnected = Boolean(bot.telegramChatId?.trim());
  const telegramConnectUrl =
    telegramConnection &&
    bot.publishedId &&
    telegramConnection.connectToken === bot.publishedId
      ? `https://t.me/${telegramConnection.botUsername}?start=${encodeURIComponent(
          telegramConnection.connectToken
        )}`
      : '';
  const showSection = (section: NonNullable<typeof sectionFilter>) =>
    sectionFilter === 'all' || sectionFilter === section;

  const refreshTelegramConnection = async () => {
    if (!bot.publishedId) {
      return;
    }

    const connection = await onRefreshTelegram(bot.publishedId);
    setTelegramConnection(connection);
    setTelegramActionError(null);
    if (
      connection.telegramChatId &&
      connection.telegramChatId !== bot.telegramChatId
    ) {
      onUpdateBot({ ...bot, telegramChatId: connection.telegramChatId });
    }
  };

  const handleRefreshTelegram = async () => {
    setTelegramActionError(null);
    setIsRefreshingTelegram(true);
    try {
      await refreshTelegramConnection();
    } catch (error) {
      setTelegramActionError(
        error instanceof Error
          ? error.message
          : 'Не вдалося оновити статус Telegram.'
      );
    } finally {
      setIsRefreshingTelegram(false);
    }
  };

  const handleDisconnectTelegram = async () => {
    setTelegramActionError(null);
    setIsDisconnectingTelegram(true);
    try {
      await onSaveTelegram({ ...bot, telegramChatId: '' });
      setManualTelegramChatId('');
    } catch (error) {
      setTelegramActionError(
        error instanceof Error
          ? error.message
          : 'Не вдалося від’єднати Telegram.'
      );
    } finally {
      setIsDisconnectingTelegram(false);
    }
  };

  const handleSaveManualTelegramChatId = async () => {
    setTelegramActionError(null);
    setIsDisconnectingTelegram(true);
    try {
      await onSaveTelegram({
        ...bot,
        telegramChatId: manualTelegramChatId.trim(),
      });
      setIsManualChatIdOpen(false);
    } catch (error) {
      setTelegramActionError(
        error instanceof Error
          ? error.message
          : 'Не вдалося зберегти Chat ID.'
      );
    } finally {
      setIsDisconnectingTelegram(false);
    }
  };

  useEffect(() => {
    setManualTelegramChatId(bot.telegramChatId || '');
  }, [bot.telegramChatId]);

  useEffect(() => {
    setTelegramConnection(null);
    setTelegramActionError(null);
  }, [bot.id, bot.publishedId]);

  useEffect(() => {
    if (
      (sectionFilter !== 'all' && sectionFilter !== 'telegram-json') ||
      isTelegramConnected ||
      !bot.publishedId
    ) {
      return;
    }

    let isActive = true;
    const checkConnection = async () => {
      try {
        const connection = await onRefreshTelegram(bot.publishedId!);
        if (!isActive) {
          return;
        }
        setTelegramConnection(connection);
        setTelegramActionError(null);
        if (
          connection.telegramChatId &&
          connection.telegramChatId !== bot.telegramChatId
        ) {
          onUpdateBot({ ...bot, telegramChatId: connection.telegramChatId });
        }
      } catch (error) {
        if (isActive) {
          setTelegramActionError(
            error instanceof Error
              ? error.message
              : 'Не вдалося перевірити підключення Telegram.'
          );
        }
      }
    };

    void checkConnection();
    const intervalId = window.setInterval(() => {
      void checkConnection();
    }, 3000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [
    sectionFilter,
    isTelegramConnected,
    bot.publishedId,
    bot.telegramChatId,
    bot,
    onRefreshTelegram,
    onUpdateBot,
  ]);

  const updateKb = <K extends keyof BotConfig['knowledgeBase']>(
    field: K,
    value: BotConfig['knowledgeBase'][K]
  ) => {
    onUpdateBot({
      ...bot,
      knowledgeBase: {
        ...bot.knowledgeBase,
        [field]: value,
      },
    });
  };

  const updateWidgetConfig = <K extends keyof WidgetConfig>(
    field: K,
    value: WidgetConfig[K]
  ) => {
    onUpdateBot({
      ...bot,
      widgetConfig: {
        ...widgetConfig,
        [field]: value,
      },
    });
  };

  const handleGenerateKnowledgeBase = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    const rawText = aiImportText.trim();
    if (!rawText || isGeneratingKnowledgeBase) {
      setAiImportError('Додайте текст для генерації бази знань.');
      return;
    }

    setAiImportError(null);
    setIsGeneratingKnowledgeBase(true);
    try {
      const { knowledgeBase, suggestions } =
        await generateKnowledgeBaseFromText(rawText);
      const suggestedBotName = suggestions.botName?.trim();
      const suggestedPersonaName = suggestions.assistantPersonaName?.trim();
      const suggestedWelcomeMessage = suggestions.welcomeMessage?.trim();
      const isDefaultBotName =
        !bot.botName.trim() ||
        bot.botName === DEFAULT_BOT_NAME ||
        /^amiGo #\d+$/.test(bot.botName);
      const isDefaultPersona =
        !bot.assistantPersonaName.trim() ||
        bot.assistantPersonaName === DEFAULT_ASSISTANT_PERSONA_NAME;
      const isDefaultWelcomeMessage =
        !bot.welcomeMessage.trim() ||
        bot.welcomeMessage === DEFAULT_WELCOME_MESSAGE;

      onUpdateBot({
        ...bot,
        botName:
          isDefaultBotName && suggestedBotName
            ? suggestedBotName
            : bot.botName,
        assistantPersonaName:
          isDefaultPersona && suggestedPersonaName
            ? suggestedPersonaName
            : bot.assistantPersonaName,
        welcomeMessage:
          isDefaultWelcomeMessage && suggestedWelcomeMessage
            ? suggestedWelcomeMessage
            : bot.welcomeMessage,
        knowledgeBase,
      });
      setIsAiImportOpen(false);
      setAiImportText('');
      setAiImportSuccess(true);
      window.setTimeout(() => setAiImportSuccess(false), 3500);
    } catch (error) {
      setAiImportError(
        error instanceof Error
          ? error.message
          : 'Не вдалося згенерувати базу знань.'
      );
    } finally {
      setIsGeneratingKnowledgeBase(false);
    }
  };

  const handleAddService = () => {
    const newService: ServiceItem = {
      id: crypto.randomUUID(),
      name: '',
      price: '',
      duration: '',
      description: '',
    };
    updateKb('services', [...bot.knowledgeBase.services, newService]);
  };

  const handleUpdateService = (
    id: string,
    field: keyof ServiceItem,
    value: string
  ) => {
    const updatedServices = bot.knowledgeBase.services.map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    updateKb('services', updatedServices);
  };

  const handleRemoveService = (id: string) => {
    const filtered = bot.knowledgeBase.services.filter((item) => item.id !== id);
    updateKb('services', filtered);
  };

  const handleAddFaq = () => {
    const newFaq: FaqItem = {
      id: crypto.randomUUID(),
      question: '',
      answer: '',
    };
    updateKb('faq', [...bot.knowledgeBase.faq, newFaq]);
  };

  const handleUpdateFaq = (
    id: string,
    field: keyof FaqItem,
    value: string
  ) => {
    const updatedFaq = bot.knowledgeBase.faq.map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    updateKb('faq', updatedFaq);
  };

  const handleRemoveFaq = (id: string) => {
    const filtered = bot.knowledgeBase.faq.filter((item) => item.id !== id);
    updateKb('faq', filtered);
  };

  const jsonPreviewData = {
    assistantPersonaName: bot.assistantPersonaName,
    tone: bot.tone,
    welcomeMessage: bot.welcomeMessage,
    knowledgeBase: bot.knowledgeBase,
  };

  const formattedJson = JSON.stringify(jsonPreviewData, null, 2);

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(formattedJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJson = () => {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeFileName =
      bot.botName.trim().toLowerCase().replace(/\s+/g, '-') || 'amigo-bot';
    link.href = url;
    link.download = `${safeFileName}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      if (!parsed.knowledgeBase || typeof parsed.knowledgeBase !== 'object') {
        throw new Error('Файл не містить об’єкт knowledgeBase.');
      }

      const importedServices: ServiceItem[] = Array.isArray(
        parsed.knowledgeBase.services
      )
        ? parsed.knowledgeBase.services.map((s: Partial<ServiceItem>) => ({
            id: s.id || crypto.randomUUID(),
            name: s.name || '',
            price: s.price || '',
            duration: s.duration || '',
            description: s.description || '',
          }))
        : [];

      const importedFaq: FaqItem[] = Array.isArray(parsed.knowledgeBase.faq)
        ? parsed.knowledgeBase.faq.map((f: Partial<FaqItem>) => ({
            id: f.id || crypto.randomUUID(),
            question: f.question || '',
            answer: f.answer || '',
          }))
        : [];

      onUpdateBot({
        ...bot,
        assistantPersonaName:
          parsed.assistantPersonaName || bot.assistantPersonaName,
        tone: parsed.tone || bot.tone,
        welcomeMessage: parsed.welcomeMessage || bot.welcomeMessage,
        knowledgeBase: {
          companyName: parsed.knowledgeBase.companyName || '',
          industry: parsed.knowledgeBase.industry || '',
          workingHours: parsed.knowledgeBase.workingHours || '',
          contacts: parsed.knowledgeBase.contacts || '',
          services: importedServices,
          faq: importedFaq,
          customRules: parsed.knowledgeBase.customRules || '',
        },
      });
    } catch {
      setImportError('Помилка читання JSON. Перевірте структуру файлу.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const inputClass =
    'studio-field w-full rounded-xl px-3.5 py-2 text-sm placeholder:text-[#8A8A84] transition-all';

  return (
    <div className="studio-editor mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 animate-message-in lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setAiImportError(null);
              setIsAiImportOpen(true);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8E3F8] bg-[#EEF4FF] px-4 py-3 text-sm font-semibold text-[#2857A7] transition-all hover:border-[#B9CCF6] hover:bg-[#E6EEFF] cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            AI-імпорт з тексту / прайсу
          </button>
          {aiImportSuccess && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-950"
            >
              <Check className="h-4 w-4 shrink-0 text-emerald-700" />
              Базу знань успішно згенеровано та імпортовано.
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E4E4E0] bg-white p-1.5">
            {([
              ['all', 'Усі секції'],
              ['persona', '1. Персона та AI'],
              ['knowledge', '2. База знань'],
              ['branding', '3. Брендинг'],
              ['telegram-json', '4. Telegram та JSON'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSectionFilter(key)}
                aria-pressed={sectionFilter === key}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  sectionFilter === key
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#5C5C58] hover:bg-[#F0EFEA] hover:text-[#141413]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={`rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3.5 ${sectionFilter !== 'all' ? 'hidden' : ''}`}>
          <div className="mt-0.5 shrink-0 rounded-xl bg-amber-100 p-2 text-amber-700">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs leading-relaxed">
            <div className="font-bold text-amber-950">
              Увага: не вписуйте конфіденційні дані
            </div>
            <p className="text-amber-950">
              Уся інформація з полів нижче використовується для відповідей у
              публічному клієнтському чаті. Не додавайте сюди паролі, токени
              доступу, закриту фінансову звітність або персональні дані клієнтів.
            </p>
          </div>
        </div>

        {showSection('persona') && (
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
            <div className="p-2 rounded-xl bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
              <Bot className="w-4 h-4" />
            </div>
            <h2>Персона та режим інтелекту</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Назва у списку ботів
              </label>
              <input
                type="text"
                value={bot.botName}
                onChange={(e) =>
                  onUpdateBot({ ...bot, botName: e.target.value })
                }
                placeholder="amiGo Консультант"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Ім’я, яким представляється ШІ
              </label>
              <input
                type="text"
                value={bot.assistantPersonaName}
                onChange={(e) =>
                  onUpdateBot({ ...bot, assistantPersonaName: e.target.value })
                }
                placeholder="amiGo"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="bot-tone" className="block text-xs font-medium text-stone-300 mb-1.5">
                Стиль спілкування
              </label>
              <select
                id="bot-tone"
                value={bot.tone}
                onChange={(e) =>
                  onUpdateBot({
                    ...bot,
                    tone: e.target.value as BotConfig['tone'],
                  })
                }
                className={inputClass}
              >
                <option value="friendly">Дружній та привітний</option>
                <option value="formal">Офіційно-діловий</option>
                <option value="concise">Максимально лаконічний</option>
              </select>
            </div>

            <div>
              <label htmlFor="bot-model" className="block text-xs font-medium text-stone-300 mb-1.5">
                AI-двигун amiGo
              </label>
              <select
                id="bot-model"
                value={bot.model}
                onChange={(event) =>
                  onUpdateBot({ ...bot, model: event.target.value })
                }
                className={inputClass}
              >
                <option value="llama-3.1-8b-instant">
                  Швидкий стандарт (Groq · Llama 3.1 8B)
                </option>
                <option value="llama-3.3-70b-versatile">
                  Поглиблений аналіз (Groq · Llama 3.3 70B)
                </option>
              </select>
              <p className="mt-1.5 text-[11px] text-stone-500">
                Основний рушій: Groq · Автоматичний резерв: Gemini
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Привітальне повідомлення в чаті
            </label>
            <textarea
              rows={2}
              value={bot.welcomeMessage}
              onChange={(e) =>
                onUpdateBot({ ...bot, welcomeMessage: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </section>
        )}

        {showSection('branding') && (
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
            <div className="p-2 rounded-xl bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
              <MessageCircle className="w-4 h-4" />
            </div>
            <h2>Дизайн віджета та брендинг</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-2">
              Основний колір
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {WIDGET_COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Вибрати колір ${color}`}
                  aria-pressed={widgetConfig.accentColor === color}
                  onClick={() => updateWidgetConfig('accentColor', color)}
                  className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                    widgetConfig.accentColor === color
                      ? 'border-white ring-2 ring-white/20'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-[#0e0d0c] px-2.5 py-1.5 text-xs text-stone-300">
                <span>Власний</span>
                <input
                  type="color"
                  aria-label="Власний колір віджета"
                  value={widgetConfig.accentColor}
                  onChange={(event) =>
                    updateWidgetConfig('accentColor', event.target.value)
                  }
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-2">
              Позиція на сторінці
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['bottom-right', 'Праворуч знизу'],
                  ['bottom-left', 'Ліворуч знизу'],
                ] as const
              ).map(([position, label]) => {
                const isSelected = widgetConfig.position === position;
                return (
                  <button
                    key={position}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => updateWidgetConfig('position', position)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-transparent'
                        : 'border-white/10 bg-white/[0.03] text-stone-300 hover:bg-white/[0.07]'
                    }`}
                    style={
                      isSelected
                        ? {
                            backgroundColor: widgetConfig.accentColor,
                            color: getContrastTextColor(
                              widgetConfig.accentColor
                            ),
                          }
                        : undefined
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Текст підказки біля кнопки запуску
            </label>
            <input
              type="text"
              value={widgetConfig.launcherGreeting}
              onChange={(event) =>
                updateWidgetConfig('launcherGreeting', event.target.value)
              }
              placeholder="Маєте питання? Підкажу за 10 сек"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              URL логотипу компанії
            </label>
            <input
              type="url"
              value={widgetConfig.logoUrl}
              onChange={(event) =>
                updateWidgetConfig('logoUrl', event.target.value)
              }
              placeholder="https://example.com/logo.png"
              className={inputClass}
            />
          </div>
        </section>
        )}

        {showSection('telegram-json') && (
          <section className="space-y-4 rounded-2xl border border-[#E4E4E0] bg-white p-5 shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#141413]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D8E3F8] bg-[#EEF4FF] text-[#2857A7]">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <h2 className="font-semibold">
                  Сповіщення менеджера (Telegram)
                </h2>
              </div>
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  isTelegramConnected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-slate-100 text-slate-700'
                }`}
              >
                {isTelegramConnected && <Check className="h-3.5 w-3.5" />}
                {isTelegramConnected ? 'Підключено' : 'Не підключено'}
              </span>
            </header>

            {isTelegramConnected ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-emerald-950">
                      Сповіщення активні
                    </p>
                    <p className="mt-1 text-xs text-emerald-900">
                      Менеджер отримуватиме повідомлення про нові звернення.
                    </p>
                    <p className="mt-2 font-mono text-xs text-emerald-900">
                      Chat ID ··· {bot.telegramChatId?.slice(-4)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDisconnectTelegram()}
                  disabled={isDisconnectingTelegram}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-white/70 hover:text-slate-900 disabled:opacity-50"
                >
                  {isDisconnectingTelegram ? 'Відключення...' : 'Відключити'}
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-[#5C5C58]">
                  Отримуйте миттєві повідомлення в Telegram, щойно клієнт
                  попросить менеджера або залишить свої контакти.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  {telegramConnectUrl ? (
                    <a
                      href={telegramConnectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#229ED9] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#168CC4]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Підключити Telegram в 1 клік
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#229ED9] px-4 py-3 text-sm font-semibold text-white opacity-60"
                    >
                      {isRefreshingTelegram ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                      Підключити Telegram в 1 клік
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleRefreshTelegram()}
                    disabled={
                      !bot.publishedId ||
                      isRefreshingTelegram ||
                      isDisconnectingTelegram
                    }
                    className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRefreshingTelegram ? 'animate-spin' : ''}`}
                    />
                    Перевірити підключення
                  </button>
                </div>

                {!bot.publishedId && (
                  <p className="text-xs text-slate-500">
                    Опублікуйте асистента, щоб створити посилання для підключення.
                  </p>
                )}

                <div className="border-t border-[#E4E4E0] pt-3">
                  <button
                    type="button"
                    aria-expanded={isManualChatIdOpen}
                    onClick={() => setIsManualChatIdOpen((open) => !open)}
                    className="text-xs font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900"
                  >
                    {isManualChatIdOpen
                      ? 'Сховати ручне введення'
                      : 'Ввести Chat ID вручну'}
                  </button>
                  {isManualChatIdOpen && (
                    <div className="mt-3 flex flex-wrap items-end gap-2">
                      <label className="min-w-[220px] flex-1 text-xs font-medium text-slate-700">
                        Chat ID
                        <input
                          type="text"
                          value={manualTelegramChatId}
                          onChange={(event) =>
                            setManualTelegramChatId(event.target.value)
                          }
                          placeholder="Наприклад, 123456789"
                          className={`${inputClass} mt-1.5`}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleSaveManualTelegramChatId()}
                        disabled={
                          !bot.publishedId ||
                          !manualTelegramChatId.trim() ||
                          isDisconnectingTelegram
                        }
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isDisconnectingTelegram ? 'Збереження...' : 'Зберегти'}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {telegramActionError && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-950"
              >
                {telegramActionError}
              </p>
            )}
          </section>
        )}

        {showSection('knowledge') && (
        <>
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
            <div className="p-2 rounded-xl bg-[#7fa885]/15 text-[#98b89c] border border-[#7fa885]/25">
              <Building2 className="w-4 h-4" />
            </div>
            <h2>Профіль компанії</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Назва компанії
              </label>
              <input
                type="text"
                value={bot.knowledgeBase.companyName}
                onChange={(e) => updateKb('companyName', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Сфера діяльності
              </label>
              <input
                type="text"
                value={bot.knowledgeBase.industry}
                onChange={(e) => updateKb('industry', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Графік роботи
              </label>
              <input
                type="text"
                value={bot.knowledgeBase.workingHours}
                onChange={(e) => updateKb('workingHours', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Контакти для зв’язку
              </label>
              <input
                type="text"
                value={bot.knowledgeBase.contacts}
                onChange={(e) => updateKb('contacts', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
              <div className="p-2 rounded-xl bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
                <Briefcase className="w-4 h-4" />
              </div>
              <h2>Послуги та прайс-лист ({bot.knowledgeBase.services.length})</h2>
            </div>
            <button
              type="button"
              onClick={handleAddService}
              className="flex items-center gap-1.5 text-xs font-semibold bg-[#dfc296]/15 hover:bg-[#dfc296]/25 text-[#dfc296] border border-[#dfc296]/25 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Додати послугу</span>
            </button>
          </div>

          <div className="space-y-3">
            {bot.knowledgeBase.services.map((service) => (
              <div
                key={service.id}
                className="bg-[#0e0d0c]/80 border border-white/10 rounded-xl p-4 space-y-3 animate-message-in"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={service.name}
                      onChange={(e) =>
                        handleUpdateService(service.id, 'name', e.target.value)
                      }
                      placeholder="Назва послуги"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={service.price}
                      onChange={(e) =>
                        handleUpdateService(service.id, 'price', e.target.value)
                      }
                      placeholder="Ціна (напр. від 400$)"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={service.duration}
                      onChange={(e) =>
                        handleUpdateService(
                          service.id,
                          'duration',
                          e.target.value
                        )
                      }
                      placeholder="Термін (напр. 5–7 днів)"
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveService(service.id)}
                    title="Видалити послугу"
                    className="p-2 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <input
                  type="text"
                  value={service.description}
                  onChange={(e) =>
                    handleUpdateService(
                      service.id,
                      'description',
                      e.target.value
                    )
                  }
                  placeholder="Короткий опис того, що входить у послугу"
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
              <div className="p-2 rounded-xl bg-[#7fa885]/15 text-[#98b89c] border border-[#7fa885]/25">
                <HelpCircle className="w-4 h-4" />
              </div>
              <h2>Часті запитання — FAQ ({bot.knowledgeBase.faq.length})</h2>
            </div>
            <button
              type="button"
              onClick={handleAddFaq}
              className="flex items-center gap-1.5 text-xs font-semibold bg-[#7fa885]/15 hover:bg-[#7fa885]/25 text-[#98b89c] border border-[#7fa885]/25 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Додати питання</span>
            </button>
          </div>

          <div className="space-y-3">
            {bot.knowledgeBase.faq.map((item) => (
              <div
                key={item.id}
                className="bg-[#0e0d0c]/80 border border-white/10 rounded-xl p-4 space-y-2.5 animate-message-in"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={item.question}
                    onChange={(e) =>
                      handleUpdateFaq(item.id, 'question', e.target.value)
                    }
                    placeholder="Питання клієнта"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFaq(item.id)}
                    title="Видалити питання"
                    className="p-2 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={item.answer}
                  onChange={(e) =>
                    handleUpdateFaq(item.id, 'answer', e.target.value)
                  }
                  placeholder="Офіційна відповідь компанії"
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <h2>Правила поведінки та обмеження ШІ</h2>
          </div>
          <textarea
            rows={3}
            value={bot.knowledgeBase.customRules}
            onChange={(e) => updateKb('customRules', e.target.value)}
            placeholder="Наприклад: Не вигадуй знижки. Якщо клієнт готовий замовити — попроси номер телефону або Telegram."
            className={inputClass}
          />
        </section>
        </>
        )}
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-0 glass-card border-[#dfc296]/20 rounded-2xl overflow-hidden flex flex-col">
        <section className="space-y-3 border-b border-white/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#f7f4ee]">
              Віджет на сайті
            </h2>
            <button
              type="button"
              onClick={() => setPreviewChatOpen((open) => !open)}
              aria-pressed={previewChatOpen}
              className="rounded-full border border-[#E4E4E0] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#5C5C58] transition-colors hover:bg-[#F0EFEA]"
            >
              {previewChatOpen ? 'Згорнути чат' : 'Відкрити чат'}
            </button>
          </div>
          <div className="relative h-72 overflow-hidden rounded-xl border border-[#E4E4E0] bg-[#F0EFEA] p-4">
            <div className="flex items-center justify-between">
              <span className="h-2 w-20 rounded-full bg-[#BEBEB8]" />
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#BEBEB8]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#BEBEB8]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#BEBEB8]" />
              </span>
            </div>
            <div className="mt-7 space-y-2">
              <span className="block h-3 w-2/3 rounded-full bg-[#CFCFC9]" />
              <span className="block h-2 w-1/2 rounded-full bg-[#D8D8D2]" />
              <div className="mt-4 grid grid-cols-3 gap-2">
                <span className="h-14 rounded-lg bg-white shadow-sm" />
                <span className="h-14 rounded-lg bg-white shadow-sm" />
                <span className="h-14 rounded-lg bg-white shadow-sm" />
              </div>
            </div>

            {previewChatOpen && <div
              className={`absolute bottom-[76px] ${
                widgetConfig.position === 'bottom-left' ? 'left-3' : 'right-3'
              } w-56 max-w-[75%] overflow-hidden rounded-xl border border-[#E4E4E0] bg-white shadow-xl`}
            >
              <div
                className="flex items-center gap-2 px-3 py-2"
                style={{
                  backgroundColor: widgetConfig.accentColor,
                  color: getContrastTextColor(widgetConfig.accentColor),
                }}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/10">
                  {previewLogoUrl && failedPreviewLogo !== previewLogoUrl ? (
                    <img
                      src={previewLogoUrl}
                      alt=""
                      className="h-full w-full object-cover"
                      onError={() => setFailedPreviewLogo(previewLogoUrl)}
                    />
                  ) : (
                    <MessageCircle className="h-4 w-4" />
                  )}
                </span>
                <span className="truncate text-xs font-semibold">
                  {bot.knowledgeBase.companyName || bot.botName}
                </span>
              </div>
              <div className="px-3 py-2 text-[10px] text-[#5C5C58]">
                Вітаю! Чим можу допомогти?
              </div>
            </div>}

            <div
              className={`absolute bottom-3 ${
                widgetConfig.position === 'bottom-left' ? 'left-3' : 'right-3'
              } flex items-center gap-2 ${
                widgetConfig.position === 'bottom-left'
                  ? 'flex-row'
                  : 'flex-row-reverse'
              }`}
            >
              <button
                type="button"
                className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-lg"
                onClick={() => setPreviewChatOpen((open) => !open)}
                aria-label={previewChatOpen ? 'Згорнути чат віджета' : 'Відкрити чат віджета'}
                style={{
                  backgroundColor: widgetConfig.accentColor,
                  color: getContrastTextColor(widgetConfig.accentColor),
                }}
              >
                {previewLogoUrl && failedPreviewLogo !== previewLogoUrl ? (
                  <img
                    src={previewLogoUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={() => setFailedPreviewLogo(previewLogoUrl)}
                  />
                ) : (
                  <MessageCircle className="h-5 w-5" />
                )}
              </button>
              {widgetConfig.launcherGreeting && !previewChatOpen && (
                <span
                  className="max-w-[170px] rounded-xl border bg-white px-3 py-2 text-[10px] leading-snug text-[#5C5C58] shadow-lg"
                  style={{ borderColor: `${widgetConfig.accentColor}66` }}
                >
                  {widgetConfig.launcherGreeting}
                </span>
              )}
            </div>
          </div>
        </section>

        {(sectionFilter === 'all' || sectionFilter === 'telegram-json') && (
        <>
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-gradient-to-r from-[#dfc296]/10 via-white/[0.02] to-transparent">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f7f4ee]">
            <FileJson className="w-4 h-4 text-[#dfc296]" />
            <span>Живий JSON бази знань</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyJson}
              title="Скопіювати JSON"
              className="flex items-center gap-1 whitespace-nowrap text-xs bg-white/5 hover:bg-white/10 text-stone-200 border border-white/10 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#7fa885]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Готово' : 'Копія'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              title="Завантажити .json файл"
              className="flex items-center gap-1 whitespace-nowrap text-xs bg-white/5 hover:bg-white/10 text-stone-200 border border-white/10 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Експорт</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Імпортувати .json файл"
              className="flex items-center gap-1 whitespace-nowrap text-xs bg-[#dfc296]/15 hover:bg-[#dfc296]/25 text-[#dfc296] border border-[#dfc296]/30 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Імпорт</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>
        </div>

        {importError && (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-950">
            {importError}
          </div>
        )}

        <pre className="p-4 text-xs font-mono text-[#a3c4a8] bg-[#0e0d0c] overflow-x-auto max-h-[75vh] overflow-y-auto leading-relaxed">
          {formattedJson}
        </pre>
        </>
        )}
      </div>

      {isAiImportOpen &&
        createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => setIsAiImportOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-kb-import-title"
            onClick={(event) => event.stopPropagation()}
            className="daylight-modal w-full max-h-[90vh] max-w-xl space-y-5 overflow-y-auto rounded-2xl border border-[#E4E4E0] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-xl border border-[#dfc296]/25 bg-[#dfc296]/15 p-2 text-[#dfc296]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2
                    id="ai-kb-import-title"
                    className="text-base font-bold text-[#f7f4ee]"
                  >
                    AI-імпорт бази знань
                  </h2>
                  <p className="text-xs leading-relaxed text-stone-400">
                    Вставте опис компанії, послуги, прайс-лист, графік роботи
                    або текст з Instagram — AI автоматично структурує базу
                    знань.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiImportOpen(false)}
                aria-label="Закрити AI-імпорт"
                className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateKnowledgeBase} className="space-y-4">
              <div>
                <label
                  htmlFor="ai-kb-source-text"
                  className="mb-1.5 block text-xs font-medium text-stone-300"
                >
                  Текст про компанію
                </label>
                <textarea
                  id="ai-kb-source-text"
                  rows={11}
                  maxLength={15000}
                  value={aiImportText}
                  onChange={(event) => setAiImportText(event.target.value)}
                  disabled={isGeneratingKnowledgeBase}
                  placeholder="Вставте сюди опис бізнесу, послуг, ціни, контакти чи графік роботи..."
                  className="w-full resize-y rounded-xl border border-white/10 bg-[#0e0d0c] px-3.5 py-3 text-sm leading-relaxed text-[#f7f4ee] placeholder:text-stone-500 focus:border-[#dfc296]/60 focus:outline-none focus:ring-2 focus:ring-[#dfc296]/20 disabled:opacity-60"
                />
                <p className="mt-1 text-right text-[10px] text-stone-500">
                  {aiImportText.length.toLocaleString('uk-UA')} / 15 000
                </p>
              </div>

              {aiImportError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-950"
                >
                  {aiImportError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAiImportOpen(false)}
                  disabled={isGeneratingKnowledgeBase}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-stone-300 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={!aiImportText.trim() || isGeneratingKnowledgeBase}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-[#E4E4E0] disabled:text-[#8A8A84]"
                >
                  {isGeneratingKnowledgeBase ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Генеруємо...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Згенерувати базу знань
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}