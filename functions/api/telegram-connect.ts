import { getSessionFromRequest } from '../utils/session';

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface Env {
  DB?: D1DatabaseLike;
  SESSION_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_BOT_USERNAME?: string;
  VITE_TELEGRAM_BOT_USERNAME?: string;
}

interface BotRow {
  id: string;
  config_json: string;
}

let telegramUsernameCache: {
  token: string;
  username: string;
  expiresAt: number;
} | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function normalizeUsername(value: string | undefined): string {
  return (value || '').trim().replace(/^@/, '');
}

async function resolveTelegramUsername(env: Env): Promise<string> {
  const configuredUsername =
    normalizeUsername(env.TELEGRAM_BOT_USERNAME) ||
    normalizeUsername(env.VITE_TELEGRAM_BOT_USERNAME);
  if (configuredUsername) {
    return configuredUsername;
  }

  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    throw new Error('Telegram bot is not configured.');
  }

  if (
    telegramUsernameCache?.token === token &&
    telegramUsernameCache.expiresAt > Date.now()
  ) {
    return telegramUsernameCache.username;
  }

  const response = await fetch(
    `https://api.telegram.org/bot${token}/getMe`,
    { method: 'GET' }
  );
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Telegram returned an invalid bot profile.');
  }

  const result = isRecord(payload) && isRecord(payload.result)
    ? payload.result
    : null;
  const username =
    result && typeof result.username === 'string'
      ? normalizeUsername(result.username)
      : '';
  if (!response.ok || !isRecord(payload) || payload.ok !== true || !username) {
    throw new Error('Unable to resolve Telegram bot username.');
  }

  telegramUsernameCache = {
    token,
    username,
    expiresAt: Date.now() + 60 * 60 * 1000,
  };
  return username;
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const session = await getSessionFromRequest(
    context.request,
    context.env.SESSION_SECRET
  ).catch(() => null);
  if (!session) {
    return jsonResponse({ error: 'Необхідна авторизація.' }, 401);
  }

  if (!context.env.DB) {
    return jsonResponse({ error: 'Базу даних D1 не підключено.' }, 500);
  }

  const botId = new URL(context.request.url).searchParams.get('botId')?.trim();
  if (!botId || !/^[a-zA-Z0-9_-]{4,64}$/.test(botId)) {
    return jsonResponse({ error: 'Не вдалося знайти опублікованого бота.' }, 400);
  }

  try {
    const bot = await context.env.DB.prepare(
      'SELECT id, config_json FROM bots WHERE id = ? AND owner_id = ? LIMIT 1'
    )
      .bind(botId, session.sub)
      .first<BotRow>();
    if (!bot) {
      return jsonResponse(
        { error: 'Опублікуйте асистента, щоб підключити Telegram.' },
        404
      );
    }

    const config: unknown = JSON.parse(bot.config_json);
    if (!isRecord(config)) {
      return jsonResponse(
        { error: 'Не вдалося завантажити налаштування асистента.' },
        500
      );
    }

    const botUsername = await resolveTelegramUsername(context.env);
    return jsonResponse(
      {
        botUsername,
        connectToken: bot.id,
        telegramChatId:
          typeof config.telegramChatId === 'string'
            ? config.telegramChatId.trim()
            : '',
      },
      200
    );
  } catch {
    console.error('Failed to resolve Telegram connection details.');
    return jsonResponse(
      { error: 'Не вдалося підготувати підключення Telegram. Спробуйте ще раз.' },
      502
    );
  }
}
