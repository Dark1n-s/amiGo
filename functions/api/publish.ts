import { getSessionFromRequest } from '../utils/session';

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  run: () => Promise<unknown>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface KVNamespaceLike {
  put: (key: string, value: string) => Promise<void>;
}

interface Env {
  DB?: D1DatabaseLike;
  BOTS_KV?: KVNamespaceLike;
  SESSION_SECRET?: string;
}

interface BotPayload {
  publishedId?: string;
  knowledgeBase?: Record<string, unknown>;
  [key: string]: unknown;
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.DB || !context.env.BOTS_KV || !context.env.SESSION_SECRET) {
      return new Response(
        JSON.stringify({ error: 'Серверне сховище не налаштовано.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const session = await getSessionFromRequest(
      context.request,
      context.env.SESSION_SECRET
    );
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Увійдіть через Google, щоб опублікувати бота.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const rawBody = (await context.request.json()) as {
      bot?: BotPayload;
    } & BotPayload;

    const bot: BotPayload | undefined = rawBody.bot ? rawBody.bot : rawBody;
    if (!bot || !bot.knowledgeBase) {
      return new Response(
        JSON.stringify({ error: 'Некоректні дані бота.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const requestedId =
      typeof bot.publishedId === 'string' ? bot.publishedId.trim() : '';
    const isValidId = /^[a-zA-Z0-9_-]{4,32}$/.test(requestedId);
    const botId = isValidId ? requestedId : crypto.randomUUID().slice(0, 8);

    if (isValidId) {
      const existing = await context.env.DB.prepare(
        'SELECT owner_id FROM bots WHERE id = ?'
      )
        .bind(botId)
        .first<{ owner_id: string }>();

      if (existing && existing.owner_id !== session.sub) {
        return new Response(
          JSON.stringify({ error: 'У вас немає прав для редагування цього бота.' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    const now = Date.now();
    const botToStore: BotPayload = {
      ...bot,
      publishedId: botId,
    };
    const serialized = JSON.stringify(botToStore);

    await context.env.DB.prepare(
      'INSERT INTO bots (id, owner_id, config_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at'
    )
      .bind(botId, session.sub, serialized, now)
      .run();

    await context.env.BOTS_KV.put(botId, serialized);

    return new Response(
      JSON.stringify({
        botId,
        id: botId,
        publishedId: botId,
        bot: botToStore,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: 'Помилка під час збереження бота.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}