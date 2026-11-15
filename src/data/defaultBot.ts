import type { BotConfig } from '../types/bot';

export function createDefaultBot(customName?: string): BotConfig {
  const botId = crypto.randomUUID();

  return {
    id: botId,
    botName: customName || 'amiGo Консультант',
    assistantPersonaName: 'amiGo',
    tone: 'friendly',
    welcomeMessage: 'Привіт! Я amiGo, віртуальний менеджер компанії. Підкажу по послугах, цінах та допоможу оформити замовлення. Що вас цікавить?',
    apiKey: '',
    model: 'gemini-2.5-flash',
    createdAt: new Date().toISOString(),
    knowledgeBase: {
      companyName: 'Digital Studio Nova',
      industry: 'Веб-розробка та дизайн',
      workingHours: 'Пн–Пт з 09:00 до 18:00',
      contacts: 'Telegram: @novastudio_ua, Email: hello@novastudio.ua',
      services: [
        {
          id: crypto.randomUUID(),
          name: 'Landing Page під ключ',
          price: 'від 400$',
          duration: '5–7 робочих днів',
          description: 'Сучасний односторінковий сайт з адаптивним дизайном, формою заявок та базовим SEO.'
        },
        {
          id: crypto.randomUUID(),
          name: 'Корпоративний багатосторінковий сайт',
          price: 'від 900$',
          duration: '14–21 робочий день',
          description: 'Повноцінний сайт компанії з каталогом послуг, блогом та адміністративною панеллю.'
        }
      ],
      faq: [
        {
          id: crypto.randomUUID(),
          question: 'Які умови оплати?',
          answer: 'Працюємо за передоплатою 50% перед стартом робіт, решта 50% — після здачі готового проєкту.'
        },
        {
          id: crypto.randomUUID(),
          question: 'Чи допомагаєте з доменом і хостингом?',
          answer: 'Так, допомагаємо зареєструвати домен та розгорнути сайт на швидкому хостингу безкоштовно в межах тарифу.'
        }
      ],
      customRules: 'Відповідай чітко за прайсом. Не вигадуй знижки, яких немає в базі. Якщо клієнт готовий замовити послугу — ввічливо попроси його ім’я та нік у Telegram або номер телефону для передачі менеджеру.'
    },
    messages: []
  };
}