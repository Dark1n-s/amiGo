import {
  buildSessionCookie,
  createSessionToken,
} from '../../utils/session'

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  run: () => Promise<unknown>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface Env {
  DB?: D1DatabaseLike;
  GOOGLE_CLIENT_ID?: string;
  SESSION_SECRET?: string;
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    if (!context.env.DB || !context.env.GOOGLE_CLIENT_ID || !context.env.SESSION_SECRET) {
      return new Response(
        JSON.stringify({ error: 'Сервер авторизації не налаштовано.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = (await context.request.json()) as { credential?: string };
    const credential = String(body.credential || '').trim();
    if (!credential) {
      return new Response(
        JSON.stringify({ error: 'Відсутній токен Google.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const googleRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        credential
      )}`
    );
    if (!googleRes.ok) {
      return new Response(
        JSON.stringify({ error: 'Недійсний токен Google.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const tokenInfo = (await googleRes.json()) as {
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string;
    };

    if (
      tokenInfo.aud !== context.env.GOOGLE_CLIENT_ID ||
      tokenInfo.email_verified !== 'true' ||
      !tokenInfo.sub ||
      !tokenInfo.email
    ) {
      return new Response(
        JSON.stringify({ error: 'Помилка перевірки акаунту Google.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const cleanEmail = tokenInfo.email.toLowerCase().trim();
    const now = Date.now();

    await context.env.DB.prepare(
      'INSERT INTO users (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email'
    )
      .bind(tokenInfo.sub, cleanEmail, now)
      .run();

    const sessionToken = await createSessionToken(
      { sub: tokenInfo.sub, email: cleanEmail },
      context.env.SESSION_SECRET
    );

    return new Response(
      JSON.stringify({
        user: { id: tokenInfo.sub, email: cleanEmail },
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': buildSessionCookie(sessionToken),
        },
      }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: 'Внутрішня помилка авторизації.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}