interface ChatRequestPayload {
  model: string;
  body: unknown;
}

export async function onRequestPost(context: {
  request: Request;
  env: { GEMINI_API_KEY?: string };
}) {
  const apiKey = context.env.GEMINI_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: { message: 'Серверний API-ключ не налаштовано в Cloudflare.' },
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { model, body } = (await context.request.json()) as ChatRequestPayload;
    const targetModel = model || 'gemini-2.5-flash';
    const googleEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`;

    const googleResponse = await fetch(googleEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await googleResponse.text();

    return new Response(data, {
      status: googleResponse.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(
      JSON.stringify({
        error: { message: 'Помилка обробки запиту на проксі-сервері.' },
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
}