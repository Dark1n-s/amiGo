type ConversationStatus = 'bot' | 'needs_human' | 'human_active';

interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'manager';
  text: string;
  timestamp: number;
}

interface ConversationRow {
  id: string;
  bot_id: string;
  owner_id: string;
  visitor_label: string;
  status: ConversationStatus;
  escalation_reason: string | null;
  messages_json: string;
  updated_at: number;
}

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  run: () => Promise<unknown>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface Env {
  DB?: D1DatabaseLike;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function parseMessages(messagesJson: string): ConversationMessage[] {
  const messages = JSON.parse(messagesJson) as ConversationMessage[];
  if (!Array.isArray(messages)) {
    throw new Error('Некоректний формат повідомлень діалогу.');
  }
  return messages;
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.DB) {
      return jsonResponse({ error: 'Базу даних D1 не підключено.' }, 500);
    }

    const url = new URL(context.request.url);
    const botId = (url.searchParams.get('botId') || '').trim();
    const sessionId = (url.searchParams.get('sessionId') || '').trim();
    if (!botId || !sessionId) {
      return jsonResponse({ error: 'Не вказано дані сесії діалогу.' }, 400);
    }

    const conversation = await context.env.DB.prepare(
      'SELECT status, messages_json FROM conversations WHERE id = ?'
    )
      .bind(`${botId}_${sessionId}`)
      .first<{ status: ConversationStatus; messages_json: string }>();

    return jsonResponse({
      status: conversation?.status || 'bot',
      messages: conversation ? parseMessages(conversation.messages_json) : [],
    });
  } catch {
    return jsonResponse({ error: 'Не вдалося оновити стан діалогу.' }, 500);
  }
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.DB) {
      return jsonResponse({ error: 'Базу даних D1 не підключено.' }, 500);
    }

    const body = (await context.request.json()) as {
      botId?: string;
      sessionId?: string;
      action?: string;
    };
    const botId = typeof body.botId === 'string' ? body.botId.trim() : '';
    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!botId || !sessionId || body.action !== 'escalate') {
      return jsonResponse({ error: 'Некоректний запит виклику менеджера.' }, 400);
    }

    const bot = await context.env.DB.prepare(
      'SELECT owner_id FROM bots WHERE id = ?'
    )
      .bind(botId)
      .first<{ owner_id: string }>();
    if (!bot) {
      return jsonResponse({ error: 'Бота не знайдено.' }, 404);
    }

    const conversationId = `${botId}_${sessionId}`;
    const current = await context.env.DB.prepare(
      'SELECT id, bot_id, owner_id, visitor_label, status, escalation_reason, messages_json, updated_at FROM conversations WHERE id = ?'
    )
      .bind(conversationId)
      .first<ConversationRow>();
    if (
      current &&
      (current.owner_id !== bot.owner_id || current.bot_id !== botId)
    ) {
      return jsonResponse({ error: 'Немає прав доступу до цього діалогу.' }, 403);
    }

    const messages = current ? parseMessages(current.messages_json) : [];
    const confirmation =
      'Ваш запит передано менеджеру. Він приєднається до чату найближчим часом.';

    if (messages[messages.length - 1]?.text !== confirmation) {
      messages.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        text: confirmation,
        timestamp: Date.now(),
      });
    }

    const now = Date.now();
    const escalationReason = 'Клієнт натиснув кнопку виклику менеджера';
    const visitorLabel =
      current?.visitor_label || `Клієнт ${sessionId.slice(0, 8)}`;

    await context.env.DB.prepare(
      'INSERT INTO conversations (id, bot_id, owner_id, visitor_label, status, escalation_reason, messages_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status, escalation_reason = excluded.escalation_reason, messages_json = excluded.messages_json, updated_at = excluded.updated_at'
    )
      .bind(
        conversationId,
        botId,
        bot.owner_id,
        visitorLabel,
        'needs_human',
        escalationReason,
        JSON.stringify(messages),
        now
      )
      .run();

    return jsonResponse({ status: 'needs_human', messages });
  } catch {
    return jsonResponse({ error: 'Не вдалося викликати менеджера.' }, 500);
  }
}
