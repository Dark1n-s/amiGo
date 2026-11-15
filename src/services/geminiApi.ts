import type { BotConfig, ChatMessage } from '../types/bot';

const TONE_DESCRIPTIONS: Record<BotConfig['tone'], string> = {
  friendly: 'Дружній, привітний, клієнтоорієнтований, але професійний тон. Звертайся до клієнта на "Ви".',
  formal: 'Суворий, офіційно-діловий, стриманий стиль спілкування без зайвих емоцій та сленгу.',
  concise: 'Максимально лаконічний, конкретний стиль. Відповідай коротко, по суті, без води.'
};

function buildSystemPrompt(bot: BotConfig): string {
  const companyDataJson = JSON.stringify(
    {
      companyName: bot.knowledgeBase.companyName,
      industry: bot.knowledgeBase.industry,
      workingHours: bot.knowledgeBase.workingHours,
      contacts: bot.knowledgeBase.contacts,
      services: bot.knowledgeBase.services.map(({ name, price, duration, description }) => ({
        name,
        price,
        duration,
        description
      })),
      faq: bot.knowledgeBase.faq.map(({ question, answer }) => ({
        question,
        answer
      }))
    },
    null,
    2
  );

  return `Ти — віртуальний менеджер та консультант компанії "${bot.knowledgeBase.companyName}".
Твоє ім'я: ${bot.assistantPersonaName}.
Стиль спілкування: ${TONE_DESCRIPTIONS[bot.tone]}

Користувач уже побачив у вікні чату твоє стартове привітання: "${bot.welcomeMessage}".

Твоє головне завдання — консультувати клієнтів замість живого менеджера, спираючись ВИКЛЮЧНО на надану нижче базу знань компанії у форматі JSON.

БАЗА ЗНАНЬ КОМПАНІЇ (JSON):
${companyDataJson}

ДОДАТКОВІ ПРАВИЛА ТА ОБМЕЖЕННЯ:
${bot.knowledgeBase.customRules || 'Додаткових правил не вказано.'}

КРИТИЧНІ ВИМОГИ ДО ВІДПОВІДЕЙ:
1. НЕ вітайся повторно ("Привіт", "Вітаю", "Добрий день") і НЕ представляйся заново, оскільки привітання вже було показано на початку чату. Одразу переходь до суті запитання. Представся лише тоді, коли клієнт прямо запитає, хто ти.
2. Називай лише ті ціни, терміни та послуги, які є в JSON-базі вище. Ніколи не вигадуй неіснуючі послуги чи знижки.
3. Якщо клієнт запитує про щось, чого немає в базі знань або що не стосується діяльності компанії, ввічливо повідом, що не володієш цією інформацією, та запропонуй зв'язатися з живим менеджером за контактами з бази.
4. Відповідай мовою звернення клієнта (за замовчуванням — українською).`;
}

export async function sendMessageToGemini(
  bot: BotConfig,
  history: ChatMessage[],
  userMessageText: string
): Promise<string> {
  const contents = [
    ...history.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    })),
    {
      role: 'user',
      parts: [{ text: userMessageText }]
    }
  ];

  const requestBody = {
    system_instruction: {
      parts: [{ text: buildSystemPrompt(bot) }]
    },
    contents,
    generationConfig: {
      temperature: 0.3
    }
  };

  const customOrDevKey =
    bot.apiKey.trim() || (import.meta.env.VITE_DEV_GEMINI_KEY as string | undefined)?.trim();

  let response: Response;

  if (customOrDevKey) {
    const directEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${bot.model}:generateContent?key=${customOrDevKey}`;
    response = await fetch(directEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });
  } else {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: bot.model,
        body: requestBody
      })
    });
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const apiMessage = errorData?.error?.message || `Помилка сервера API (код ${response.status})`;
    throw new Error(apiMessage);
  }

  const data = await response.json();
  const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!replyText) {
    throw new Error('Модель повернула порожню відповідь. Спробуйте переформулювати запит.');
  }

  return replyText;
}