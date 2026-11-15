interface KVNamespaceLike {
  get: (key: string) => Promise<string | null>;
}

interface Env {
  BOTS_KV: KVNamespaceLike;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

export async function onRequestGet(context: {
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

    const url = new URL(context.request.url);
    const id = (
      url.searchParams.get('id') ||
      url.searchParams.get('bot') ||
      context.request.headers.get('X-Bot-Id') ||
      ''
    ).trim();

    if (!VALID_ID_REGEX.test(id)) {
      return new Response(
        JSON.stringify({
          error: `Невірний ідентифікатор бота (${id || 'порожній'}).`,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const raw = await context.env.BOTS_KV.get(id);
    if (!raw) {
      return new Response(
        JSON.stringify({ error: 'Консультанта не знайдено.' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const stored = JSON.parse(raw);

    const publicProfile = {
      id: stored.id,
      botName: stored.botName,
      assistantPersonaName: stored.assistantPersonaName,
      welcomeMessage: stored.welcomeMessage,
      companyName: stored.knowledgeBase?.companyName || '',
      industry: stored.knowledgeBase?.industry || '',
      workingHours: stored.knowledgeBase?.workingHours || '',
    };

    return new Response(JSON.stringify(publicProfile), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Помилка завантаження профілю бота.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}