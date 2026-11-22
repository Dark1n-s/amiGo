import { getSessionFromRequest } from '../../utils/session';

interface Env {
  SESSION_SECRET?: string;
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const session = await getSessionFromRequest(
    context.request,
    context.env.SESSION_SECRET
  );
  if (!session) {
    return new Response(JSON.stringify({ user: null }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(
    JSON.stringify({ user: { id: session.sub, email: session.email } }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}