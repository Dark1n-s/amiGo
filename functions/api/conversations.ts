import { getSessionFromRequest } from '../utils/session';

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
  visitorContact: string | null;
  status: ConversationStatus;
  escalation_reason: string | null;
  messages_json: string;
  updated_at: number;
}

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
  run: () => Promise<unknown>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface Env {
  DB?: D1DatabaseLike;
  SESSION_SECRET?: string;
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

function toConversation(row: ConversationRow) {
  const messages = JSON.parse(row.messages_json) as ConversationMessage[];
  if (!Array.isArray(messages)) {
    throw new Error('Некоректний формат повідомлень діалогу.');
  }

  return {
    id: row.id,
    bot_id: row.bot_id,
    owner_id: row.owner_id,
    visitor_label: row.visitor_label,
    visitorContact: row.visitorContact,
    status: row.status,
    escalation_reason: row.escalation_reason,
    messages,
    updated_at: row.updated_at,
  };
}

async function getAuthenticatedContext(context: {
  request: Request;
  env: Env;
}) {
  const session = await getSessionFromRequest(
    context.request,
    context.env.SESSION_SECRET
  );
  if (!session) {
    return {
      ok: false as const,
      response: jsonResponse({ error: 'Необхідна авторизація.' }, 401),
    };
  }
  if (!context.env.DB) {
    return {
      ok: false as const,
      response: jsonResponse({ error: 'Базу даних D1 не підключено.' }, 500),
    };
  }
  return { ok: true as const, session, db: context.env.DB };
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    const auth = await getAuthenticatedContext(context);
    if (!auth.ok) return auth.response;

    const { results } = await auth.db
      .prepare(
        "SELECT id, bot_id, owner_id, visitor_label, status, escalation_reason, messages_json, visitor_contact as visitorContact, updated_at FROM conversations WHERE owner_id = ? ORDER BY CASE status WHEN 'needs_human' THEN 0 WHEN 'human_active' THEN 1 ELSE 2 END, updated_at DESC"
      )
      .bind(auth.session.sub)
      .all<ConversationRow>();

    return jsonResponse({ conversations: results.map(toConversation) });
  } catch {
    return jsonResponse({ error: 'Не вдалося завантажити діалоги.' }, 500);
  }
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    const auth = await getAuthenticatedContext(context);
    if (!auth.ok) return auth.response;

    const body = (await context.request.json()) as {
      conversationId?: string;
      action?: string;
      message?: string;
    };
    const conversationId =
      typeof body.conversationId === 'string' ? body.conversationId.trim() : '';
    if (!conversationId) {
      return jsonResponse({ error: 'Не вказано ідентифікатор діалогу.' }, 400);
    }

    if (!['reply', 'release', 'escalate'].includes(body.action || '')) {
      return jsonResponse({ error: 'Невідома дія для діалогу.' }, 400);
    }

    const conversation = await auth.db
      .prepare(
        'SELECT id, bot_id, owner_id, visitor_label, status, escalation_reason, messages_json, visitor_contact as visitorContact, updated_at FROM conversations WHERE id = ? AND owner_id = ?'
      )
      .bind(conversationId, auth.session.sub)
      .first<ConversationRow>();

    if (!conversation) {
      return jsonResponse(
        { error: 'Діалог не знайдено або немає прав доступу.' },
        404
      );
    }

    const messages = JSON.parse(conversation.messages_json) as ConversationMessage[];
    let status = conversation.status;
    let escalationReason = conversation.escalation_reason;
    const updatedAt = Date.now();

    if (body.action === 'reply') {
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        return jsonResponse({ error: 'Повідомлення не може бути порожнім.' }, 400);
      }

      messages.push({
        id: crypto.randomUUID(),
        role: 'manager',
        text: message,
        timestamp: updatedAt,
      });
      status = 'human_active';
      escalationReason = null;
    } else if (body.action === 'release') {
      status = 'bot';
      escalationReason = null;
    } else {
      status = 'needs_human';
      escalationReason =
        escalationReason || 'Потрібна додаткова допомога менеджера';
    }

    await auth.db
      .prepare(
        'UPDATE conversations SET messages_json = ?, status = ?, escalation_reason = ?, updated_at = ? WHERE id = ? AND owner_id = ?'
      )
      .bind(
        JSON.stringify(messages),
        status,
        escalationReason,
        updatedAt,
        conversationId,
        auth.session.sub
      )
      .run();

    return jsonResponse({
      conversation: {
        id: conversation.id,
        bot_id: conversation.bot_id,
        owner_id: conversation.owner_id,
        visitor_label: conversation.visitor_label,
        visitorContact: conversation.visitorContact,
        status,
        escalation_reason: escalationReason,
        messages,
        updated_at: updatedAt,
      },
    });
  } catch {
    return jsonResponse({ error: 'Не вдалося оновити діалог.' }, 500);
  }
}
