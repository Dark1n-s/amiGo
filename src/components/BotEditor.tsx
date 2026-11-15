import { useState, useRef } from 'react';
import {
  Key,
  Bot,
  Building2,
  Briefcase,
  HelpCircle,
  ShieldAlert,
  Plus,
  Trash2,
  Copy,
  Check,
  Download,
  Upload,
  Eye,
  EyeOff,
  FileJson,
} from 'lucide-react';
import type { BotConfig, ServiceItem, FaqItem } from '../types/bot';

interface BotEditorProps {
  bot: BotConfig;
  onUpdateBot: (updatedBot: BotConfig) => void;
}

export function BotEditor({ bot, onUpdateBot }: BotEditorProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    'w-full bg-[#0e0d0c] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-[#f7f4ee] placeholder-stone-500 focus:outline-none focus:border-[#dfc296]/60 focus:ring-2 focus:ring-[#dfc296]/20 transition-all';

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-message-in">
      <div className="lg:col-span-7 space-y-6">
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
              <div className="p-2 rounded-xl bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
                <Key className="w-4 h-4" />
              </div>
              <h2>Власний Gemini API (опціонально)</h2>
            </div>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-[#dfc296] hover:text-[#f3efe6] underline decoration-[#dfc296]/50"
            >
              Отримати ключ
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Персональний API Key (BYOK)
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={bot.apiKey}
                  onChange={(e) =>
                    onUpdateBot({ ...bot, apiKey: e.target.value })
                  }
                  placeholder="Залиште порожнім для серверного ключа"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer"
                >
                  {showApiKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Модель ШІ
              </label>
              <select
                value={bot.model}
                onChange={(e) => onUpdateBot({ ...bot, model: e.target.value })}
                className={inputClass}
              >
                <option value="gemini-2.5-flash">
                  gemini-2.5-flash (Швидка, рекомендована)
                </option>
                <option value="gemini-2.5-pro">
                  gemini-2.5-pro (Складна аналітика)
                </option>
                <option value="gemini-2.0-flash">
                  gemini-2.0-flash (Базова)
                </option>
              </select>
            </div>
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[#f7f4ee] font-semibold">
            <div className="p-2 rounded-xl bg-white/[0.06] text-[#f3efe6] border border-white/15">
              <Bot className="w-4 h-4" />
            </div>
            <h2>Персона та роль асистента</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Стиль спілкування
              </label>
              <select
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
                    className="p-2 text-stone-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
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
                    className="p-2 text-stone-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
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
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-400/20">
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
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-0 glass-card border-[#dfc296]/20 rounded-2xl overflow-hidden flex flex-col">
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
              className="flex items-center gap-1 text-xs bg-white/5 hover:bg-white/10 text-stone-200 border border-white/10 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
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
              className="flex items-center gap-1 text-xs bg-white/5 hover:bg-white/10 text-stone-200 border border-white/10 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Експорт</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Імпортувати .json файл"
              className="flex items-center gap-1 text-xs bg-[#dfc296]/15 hover:bg-[#dfc296]/25 text-[#dfc296] border border-[#dfc296]/30 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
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
          <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/25 text-xs text-rose-300">
            {importError}
          </div>
        )}

        <pre className="p-4 text-xs font-mono text-[#a3c4a8] bg-[#0e0d0c] overflow-x-auto max-h-[75vh] overflow-y-auto leading-relaxed">
          {formattedJson}
        </pre>
      </div>
    </div>
  );
}