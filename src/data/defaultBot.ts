import type { BotConfig } from '../types/bot';

export const DEFAULT_BOT_NAME = 'amiGo Консультант';
export const DEFAULT_ASSISTANT_PERSONA_NAME = 'amiGo';
export const DEFAULT_WELCOME_MESSAGE =
  'Вітаю! Я віртуальний консультант. Підкажу по послугах, вартості та термінах виконання. Що вас цікавить?';

export function createDefaultBot(customName?: string): BotConfig {
  return {
    id: crypto.randomUUID(),
    botName: customName || DEFAULT_BOT_NAME,
    telegramChatId: '',
    widgetConfig: {
      accentColor: '#dfc296',
      position: 'bottom-right',
      launcherGreeting: 'Маєте питання? Підкажу за 10 сек',
      logoUrl: '',
    },
    assistantPersonaName: DEFAULT_ASSISTANT_PERSONA_NAME,
    tone: 'friendly',
    welcomeMessage: DEFAULT_WELCOME_MESSAGE,
    model: 'llama-3.3-70b-versatile',
    knowledgeBase: {
      companyName: 'Finita Studio',
      industry: 'Веб-розробка та дизайн',
      workingHours: 'Пн–Пт: 09:00 – 19:00',
      contacts: 'Telegram: @finita_studio | Email: hello@finita.studio',
      services: [
        {
          id: crypto.randomUUID(),
          name: 'Лендінг під ключ',
          price: 'від 450$',
          duration: '5–7 робочих днів',
          description:
            'Унікальний дизайн, адаптивна верстка, підключення форм та деплой.',
        },
        {
          id: crypto.randomUUID(),
          name: 'Корпоративний сайт',
          price: 'від 900$',
          duration: '12–18 робочих днів',
          description:
            'Багатосторінкова структура, CMS або інтеграція з CRM та аналітикою.',
        },
      ],
      faq: [
        {
          id: crypto.randomUUID(),
          question: 'Як відбувається оплата?',
          answer:
            'Працюємо за передоплатою 50% перед стартом розробки, решта 50% — після демонстрації готового проєкту.',
        },
      ],
      customRules:
        'Якщо клієнт зацікавлений у замовленні — запропонуй залишити контакт або написати в Telegram.',
    },
    messages: [],
  };
}