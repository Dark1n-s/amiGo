import type { BotConfig } from '../types/bot';

export function createDefaultBot(customName?: string): BotConfig {
  return {
    id: crypto.randomUUID(),
    botName: customName || 'amiGo Консультант',
    assistantPersonaName: 'amiGo',
    tone: 'friendly',
    welcomeMessage:
      'Вітаю! Я віртуальний консультант. Підкажу по послугах, вартості та термінах виконання. Що вас цікавить?',
    model: 'gemini-2.5-flash',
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