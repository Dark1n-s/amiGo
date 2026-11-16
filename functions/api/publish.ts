interface KVNamespaceLike {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string) => Promise<void>;
}

interface Env {
  BOTS_KV: KVNamespaceLike;
}

interface PublishPayload {
  bot?: {
    publishedId?: string;
    botName?: string;
    assistantPersonaName?: string;
    tone?: string;
    welcomeMessage?: string;
    model?: string;
    knowledgeBase?: {
      companyName?: string;
      industry?: string;
      workingHours?: string;
      contacts?: string;
      services?: unknown[];
      faq?: unknown[];
      customRules?: string;
    };
  };
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

function generateShortId(length = 6): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

function normalizeModel(model?: string): string {
  if (model === 'gemini-3.8-pro' || model === 'gemini-2.5-pro') {
    return 'gemini-3.8-pro';
  }
  return 'gemini-3.8-flash';
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.BOTS_KV) {
      return new Response(
        JSON.stringify({ error: 'Сховище BOTS_KV не підключено.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = (await context.request.json()) as PublishPayload;
    const rawBot = body.bot;

    if (!rawBot || !rawBot.knowledgeBase) {
      return new Response(
        JSON.stringify({ error: 'Некоректна конфігурація бота.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const existingId =
      typeof rawBot.publishedId === 'string' &&
      VALID_ID_REGEX.test(rawBot.publishedId.trim())
        ? rawBot.publishedId.trim()
        : null;

    const botId = existingId || generateShortId(6);

    const sanitizedBot = {
      id: botId,
      botName: String(rawBot.botName || 'amiGo Консультант').slice(0, 80),
      assistantPersonaName: String(
        rawBot.assistantPersonaName || 'amiGo'
      ).slice(0, 60),
      tone: ['friendly', 'formal', 'concise'].includes(String(rawBot.tone))
        ? String(rawBot.tone)
        : 'friendly',
      welcomeMessage: String(
        rawBot.welcomeMessage || 'Вітаю! Чим можу допомогти?'
      ).slice(0, 500),
      model: normalizeModel(rawBot.model),
      knowledgeBase: {
        companyName: String(rawBot.knowledgeBase.companyName || '').slice(
          0,
          120
        ),
        industry: String(rawBot.knowledgeBase.industry || '').slice(0, 120),
        workingHours: String(rawBot.knowledgeBase.workingHours || '').slice(
          0,
          120
        ),
        contacts: String(rawBot.knowledgeBase.contacts || '').slice(0, 300),
        services: Array.isArray(rawBot.knowledgeBase.services)
          ? rawBot.knowledgeBase.services.slice(0, 50)
          : [],
        faq: Array.isArray(rawBot.knowledgeBase.faq)
          ? rawBot.knowledgeBase.faq.slice(0, 50)
          : [],
        customRules: String(rawBot.knowledgeBase.customRules || '').slice(
          0,
          1500
        ),
      },
      updatedAt: new Date().toISOString(),
    };

    await context.env.BOTS_KV.put(botId, JSON.stringify(sanitizedBot));

    return new Response(JSON.stringify({ botId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Не вдалося опублікувати бота.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}