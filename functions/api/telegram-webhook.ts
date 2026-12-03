import { onRequestPost as handleChatRequest } from './chat';

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  run: () => Promise<{ meta?: { changes?: number } }>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface KVNamespaceLike {
  get: (key: string) => Promise<string | null>;
  put?: (key: string, value: string) => Promise<void>;
}

interface Env {
  TELEGRAM_BOT_TOKEN?: string;
  XAI_API_KEY?: string;
  XAI_API_KEYS?: string;
  GROK_API_KEY?: string;
  GROK_API_KEYS?: string;
  GEMINI_API_KEY?: string;
  GEMINI_API_KEYS?: string;
  DB?: D1DatabaseLike;
  BOTS_KV?: KVNamespaceLike;
  [key: `XAI_API_KEY_${number}`]: string | undefined;
  [key: `GROK_API_KEY_${number}`]: string | undefined;
  [key: `GEMINI_API_KEY_${number}`]: string | undefined;
}

interface BotRow {
  id: string;
  config_json: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function sendTelegramMessage(
  token: string,
  chatId: string,
  text: string
): Promise<Response> {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      }
    );
    const payload: unknown = await response.json();
    const result = isRecord(payload) ? payload : {};
    if (!response.ok || result.ok === false) {
      const description =
        typeof result.description === 'string' ? result.description : '';
      throw new Error(
        description || `Telegram returned HTTP ${response.status}.`
      );
    }
    return new Response('ok');
  } catch (error) {
    console.error('Failed to send Telegram webhook reply.', error);
    return new Response('Failed to send Telegram reply', { status: 502 });
  }
}

function getManualConnectionMessage(chatId: string): string {
  return [
    `Ваш Telegram Chat ID: ${chatId}`,
    'Спочатку опублікуйте бота в студії, а потім натисніть «Підключити в 1 клік».',
  ].join('\n');
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  let update: unknown;
  try {
    update = await context.request.json();
  } catch {
    return new Response('Invalid update', { status: 400 });
  }

  if (!isRecord(update)) {
    return new Response('Invalid update', { status: 400 });
  }
  const message = isRecord(update.message) ? update.message : null;
  const chat = message && isRecord(message.chat) ? message.chat : null;
  const chatIdValue = chat?.id;
  const messageText = message?.text;
  if (
    typeof chatIdValue !== 'number' ||
    !Number.isFinite(chatIdValue) ||
    typeof messageText !== 'string'
  ) {
    return new Response('ok');
  }

  const token = context.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return new Response('Telegram bot is not configured', { status: 500 });
  }

  const chatId = String(chatIdValue);
  const isStartCommand = /^\/start(?:\s|$)/.test(messageText);
  if (!isStartCommand) {
    if (messageText.startsWith('/')) return new Response('ok');
    if (!context.env.DB) {
      return sendTelegramMessage(
        token,
        chatId,
        'Базу даних бота не налаштовано. Спробуйте пізніше.'
      );
    }

    try {
      const botRow = await context.env.DB.prepare(
        "SELECT id, config_json FROM bots WHERE json_extract(config_json, '$.telegramChatId') = ? LIMIT 1"
      )
        .bind(chatId)
        .first<BotRow>();
      if (!botRow) {
        return sendTelegramMessage(
          token,
          chatId,
          'Спочатку підключіть бота через посилання у студії amiGo.'
        );
      }

      const config: unknown = JSON.parse(botRow.config_json);
      if (!isRecord(config) || !isRecord(config.knowledgeBase)) {
        console.error('Bot config is invalid for Telegram response.');
        return sendTelegramMessage(
          token,
          chatId,
          'Не вдалося завантажити конфігурацію бота.'
        );
      }

      const chatRequest = new Request(
        new URL('/api/chat', context.request.url),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bot: config, message: messageText }),
        }
      );
      const chatResponse = await handleChatRequest({
        request: chatRequest,
        env: context.env,
      });
      const result: unknown = await chatResponse.json().catch(() => null);
      if (
        !chatResponse.ok ||
        !isRecord(result) ||
        typeof result.reply !== 'string' ||
        !result.reply.trim()
      ) {
        const error =
          isRecord(result) && typeof result.error === 'string'
            ? result.error
            : 'Не вдалося отримати відповідь від бота.';
        return sendTelegramMessage(token, chatId, error);
      }

      return sendTelegramMessage(token, chatId, result.reply.trim());
    } catch (error) {
      console.error('Failed to generate Telegram bot response.', error);
      return sendTelegramMessage(
        token,
        chatId,
        'Не вдалося отримати відповідь від бота. Спробуйте пізніше.'
      );
    }
  }

  const startMatch = messageText.match(
    /^\/start\s+([a-zA-Z0-9_-]{4,32})$/
  );
  if (!startMatch) {
    return sendTelegramMessage(
      token,
      chatId,
      getManualConnectionMessage(chatId)
    );
  }

  const botId = startMatch[1];
  if (!context.env.DB) {
    console.error('Cannot bind Telegram chat: D1 database is not configured.');
    return sendTelegramMessage(
      token,
      chatId,
      `Не вдалося автоматично підключити бота. ${getManualConnectionMessage(
        chatId
      )}`
    );
  }

  let botRow: BotRow | null;
  try {
    botRow = await context.env.DB.prepare(
      'SELECT id, config_json FROM bots WHERE id = ?'
    )
      .bind(botId)
      .first<BotRow>();
  } catch (error) {
    console.error('Failed to look up bot for Telegram binding.', error);
    return sendTelegramMessage(
      token,
      chatId,
      `Не вдалося автоматично підключити бота. ${getManualConnectionMessage(
        chatId
      )}`
    );
  }

  if (!botRow) {
    return sendTelegramMessage(
      token,
      chatId,
      getManualConnectionMessage(chatId)
    );
  }

  let config: unknown;
  try {
    config = JSON.parse(botRow.config_json);
  } catch (error) {
    console.error('Failed to parse bot config during Telegram binding.', error);
    return sendTelegramMessage(
      token,
      chatId,
      `Не вдалося прочитати конфігурацію бота. ${getManualConnectionMessage(
        chatId
      )}`
    );
  }

  if (!isRecord(config)) {
    console.error('Bot config is not an object during Telegram binding.');
    return sendTelegramMessage(
      token,
      chatId,
      `Не вдалося прочитати конфігурацію бота. ${getManualConnectionMessage(
        chatId
      )}`
    );
  }

  const updatedJson = JSON.stringify({ ...config, telegramChatId: chatId });
  try {
    const result = await context.env.DB.prepare(
      'UPDATE bots SET config_json = ?, updated_at = ? WHERE id = ?'
    )
      .bind(updatedJson, Date.now(), botId)
      .run();

    if (result.meta?.changes === 0) {
      return sendTelegramMessage(
        token,
        chatId,
        getManualConnectionMessage(chatId)
      );
    }

    await context.env.BOTS_KV?.put?.(botId, updatedJson);
  } catch (error) {
    console.error('Failed to save Telegram chat binding.', error);
    return sendTelegramMessage(
      token,
      chatId,
      `Не вдалося зберегти підключення. ${getManualConnectionMessage(chatId)}`
    );
  }

  const botName =
    typeof config.botName === 'string' && config.botName.trim()
      ? config.botName.trim()
      : botRow.id;
  return sendTelegramMessage(
    token,
    chatId,
    `Сповіщення Telegram для бота «${botName}» підключено.`
  );
}
