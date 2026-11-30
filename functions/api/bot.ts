interface KVNamespaceLike {
  get: (key: string) => Promise<string | null>;
  put?: (key: string, value: string) => Promise<void>;
}

interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
}

interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

interface Env {
  BOTS_KV?: KVNamespaceLike;
  DB?: D1DatabaseLike;
}

interface StoredBot {
  botName?: unknown;
  assistantPersonaName?: unknown;
  welcomeMessage?: unknown;
  knowledgeBase?: {
    companyName?: unknown;
    industry?: unknown;
    workingHours?: unknown;
  };
  widgetConfig?: {
    accentColor?: unknown;
    position?: unknown;
    launcherGreeting?: unknown;
    logoUrl?: unknown;
  };
}

interface WidgetConfig {
  accentColor: string;
  position: 'bottom-right' | 'bottom-left';
  launcherGreeting: string;
  logoUrl: string;
}

interface PublicBotProfile {
  id: string;
  botName: string;
  assistantPersonaName: string;
  welcomeMessage: string;
  companyName: string;
  industry: string;
  workingHours: string;
  widgetConfig: WidgetConfig;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;
const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  accentColor: '#dfc296',
  position: 'bottom-right',
  launcherGreeting: 'Маєте питання? Підкажу за 10 сек',
  logoUrl: '',
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function getWidgetConfig(config: StoredBot['widgetConfig']): WidgetConfig {
  const accentColor = asString(config?.accentColor);
  const position = config?.position;
  const launcherGreeting = config?.launcherGreeting;
  const logoUrl = asString(config?.logoUrl).trim();

  return {
    accentColor: /^#[\da-f]{6}$/i.test(accentColor)
      ? accentColor
      : DEFAULT_WIDGET_CONFIG.accentColor,
    position:
      position === 'bottom-left' || position === 'bottom-right'
        ? position
        : DEFAULT_WIDGET_CONFIG.position,
    launcherGreeting:
      typeof launcherGreeting === 'string'
        ? launcherGreeting
        : DEFAULT_WIDGET_CONFIG.launcherGreeting,
    logoUrl: /^https?:\/\//i.test(logoUrl) ? logoUrl : '',
  };
}

export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const botId =
      [
        url.searchParams.get('id'),
        url.searchParams.get('botId'),
        context.request.headers.get('X-Bot-Id'),
      ]
        .map((value) => value?.trim() || '')
        .find(Boolean) || '';

    if (!botId) {
      return jsonResponse({ error: 'Не вказано ID бота.' }, 400);
    }

    if (!VALID_ID_REGEX.test(botId)) {
      return jsonResponse(
        { error: `Невірний ідентифікатор бота (${botId}).` },
        400
      );
    }

    let raw = '';
    if (context.env.BOTS_KV) {
      try {
        raw = (await context.env.BOTS_KV.get(botId)) || '';
      } catch (error) {
        console.error('Failed to load public bot profile from KV.', error);
      }
    }

    if (!raw) {
      const row = await context.env.DB?.prepare(
        'SELECT id, config_json FROM bots WHERE id = ?'
      )
        .bind(botId)
        .first<{ id: string; config_json: string }>();

      if (!row) {
        return jsonResponse({ error: 'Консультанта не знайдено.' }, 404);
      }

      raw = row.config_json;
      if (context.env.BOTS_KV?.put) {
        try {
          await context.env.BOTS_KV.put(botId, row.config_json);
        } catch (error) {
          console.error('Failed to backfill public bot profile in KV.', error);
        }
      }
    }

    const stored = JSON.parse(raw) as StoredBot;
    const publicProfile: PublicBotProfile = {
      id: botId,
      botName: asString(stored.botName),
      assistantPersonaName: asString(stored.assistantPersonaName),
      welcomeMessage: asString(stored.welcomeMessage),
      companyName: asString(stored.knowledgeBase?.companyName),
      industry: asString(stored.knowledgeBase?.industry),
      workingHours: asString(stored.knowledgeBase?.workingHours),
      widgetConfig: getWidgetConfig(stored.widgetConfig),
    };

    return jsonResponse(publicProfile, 200);
  } catch {
    return jsonResponse(
      { error: 'Помилка завантаження профілю бота.' },
      500
    );
  }
}
