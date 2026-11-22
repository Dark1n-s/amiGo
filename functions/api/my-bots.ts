import { getSessionFromRequest } from '../utils/session';

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
  run: () => Promise<{ meta?: { changes?: number } }>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface KVNamespaceLike {
  delete: (key: string) => Promise<void>;
}

interface Env {
  DB?: D1DatabaseLike;
  BOTS_KV?: KVNamespaceLike;
  SESSION_SECRET?: string;
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.DB) {
      return new Response(
        JSON.stringify({ error: 'Базу даних D1 не підключено.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const session = await getSessionFromRequest(
      context.request,
      context.env.SESSION_SECRET
    );
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Необхідна авторизація.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { results } = await context.env.DB.prepare(
      'SELECT id, config_json, updated_at FROM bots WHERE owner_id = ? ORDER BY updated_at DESC'
    )
      .bind(session.sub)
      .all<{ id: string; config_json: string; updated_at: number }>();

    const bots = results
      .map((row) => {
        try {
          const parsed = JSON.parse(row.config_json) as Record<string, unknown>;
          return {
            ...parsed,
            publishedId: row.id,
            updatedAt: row.updated_at,
          };
        } catch {
          return null;
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return new Response(JSON.stringify({ bots }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Не вдалося завантажити список ботів.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

export async function onRequestDelete(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.DB) {
      return new Response(
        JSON.stringify({ error: 'Базу даних D1 не підключено.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const session = await getSessionFromRequest(
      context.request,
      context.env.SESSION_SECRET
    );
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Необхідна авторизація.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(context.request.url);
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) {
      return new Response(
        JSON.stringify({ error: 'Не вказано ідентифікатор бота.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const result = await context.env.DB.prepare(
      'DELETE FROM bots WHERE id = ? AND owner_id = ?'
    )
      .bind(id, session.sub)
      .run();

    const deletedCount = result.meta?.changes || 0;
    if (deletedCount === 0) {
      return new Response(
        JSON.stringify({ error: 'Бота не знайдено або немає прав на видалення.' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (context.env.BOTS_KV) {
      await context.env.BOTS_KV.delete(id);
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Помилка під час видалення бота.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}