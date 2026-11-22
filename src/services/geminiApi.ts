import type { BotConfig, ChatMessage, PublicBotProfile } from '../types/bot';

export async function publishBotToKv(bot: BotConfig): Promise<string> {
  const response = await fetch('/api/publish', {
    credentials: 'include',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bot }),
  });

  const data = (await response.json()) as {
    botId?: string;
    publishedId?: string;
    id?: string;
    error?: string;
  };

  const assignedId = data.botId || data.publishedId || data.id;

  if (!response.ok || !assignedId) {
    throw new Error(data.error || 'Не вдалося опублікувати бота.');
  }

  return assignedId;
}

export async function fetchPublicBotProfile(
  botId: string
): Promise<PublicBotProfile> {
  const cleanId = botId.trim();
  const response = await fetch(`/api/bot?id=${encodeURIComponent(cleanId)}`, {
    cache: 'no-store',
    headers: {
      'X-Bot-Id': cleanId,
    },
  });
  const data = (await response.json()) as PublicBotProfile & { error?: string };

  if (!response.ok || !data.id) {
    throw new Error(data.error || 'Консультанта не знайдено.');
  }

  return data;
}

export async function sendStudioMessage(
  bot: BotConfig,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bot,
      history: history.map((m) => ({ role: m.role, text: m.text })),
      message: userMessage,
    }),
  });

  const data = (await response.json()) as { reply?: string; error?: string };

  if (!response.ok || !data.reply) {
    throw new Error(data.error || 'Не вдалося отримати відповідь.');
  }

  return data.reply;
}

export async function sendPublicMessage(
  botId: string,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      botId: botId.trim(),
      history: history.map((m) => ({ role: m.role, text: m.text })),
      message: userMessage,
    }),
  });

  const data = (await response.json()) as { reply?: string; error?: string };

  if (!response.ok || !data.reply) {
    throw new Error(data.error || 'Не вдалося отримати відповідь.');
  }

  return data.reply;
}