import type {
  BotConfig,
  ChatMessage,
  KnowledgeBase,
  PublicBotProfile,
} from '../types/bot';
import type {
  ConversationRecord,
  ConversationStatus,
} from '../types/conversations';
import { readApiResponseJson } from '../utils/apiResponse';

export interface PublicMessageResult {
  reply: string;
  status?: ConversationStatus;
  silent?: boolean;
  humanActive?: boolean;
  messageId?: string;
  provider?: 'groq' | 'gemini';
  isFallback?: boolean;
  fallbackReason?: string;
}

export interface StudioMessageResult {
  reply: string;
  provider?: 'groq' | 'gemini';
  isFallback?: boolean;
  fallbackReason?: string;
}

export interface GeneratedKnowledgeBase {
  knowledgeBase: KnowledgeBase;
  suggestions: {
    botName?: string;
    assistantPersonaName?: string;
    welcomeMessage?: string;
  };
  provider?: 'groq' | 'gemini';
  isFallback?: boolean;
  fallbackReason?: string;
}

export interface TelegramConnectionInfo {
  botUsername: string;
  connectToken: string;
  telegramChatId: string;
}

export async function fetchTelegramConnectionInfo(
  botId: string
): Promise<TelegramConnectionInfo> {
  const response = await fetch(
    `/api/telegram-connect?botId=${encodeURIComponent(botId)}`,
    { credentials: 'include', cache: 'no-store' }
  );
  const data = await readApiResponseJson<
    TelegramConnectionInfo & { error?: string }
  >(response);

  if (
    !response.ok ||
    !data.botUsername ||
    !data.connectToken ||
    typeof data.telegramChatId !== 'string'
  ) {
    throw new Error(data.error || 'Не вдалося перевірити підключення Telegram.');
  }

  return data;
}

export async function publishBotToKv(bot: BotConfig): Promise<string> {
  const response = await fetch('/api/publish', {
    credentials: 'include',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bot }),
  });

  const data = await readApiResponseJson<{
    botId?: string;
    publishedId?: string;
    id?: string;
    error?: string;
  }>(response);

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
  if (!cleanId) {
    throw new Error('Не вказано ID бота.');
  }

  const response = await fetch(`/api/bot?id=${encodeURIComponent(cleanId)}`, {
    cache: 'no-store',
    headers: {
      'X-Bot-Id': cleanId,
    },
  });
  const data = await readApiResponseJson<
    PublicBotProfile & { error?: string }
  >(response);

  if (!response.ok || !data.id) {
    throw new Error(data.error || 'Консультанта не знайдено.');
  }

  return data;
}

export async function sendStudioMessage(
  bot: BotConfig,
  history: ChatMessage[],
  userMessage: string
): Promise<StudioMessageResult> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bot,
      history: history.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      })),
      message: userMessage,
    }),
  });

  const data = await readApiResponseJson<
    StudioMessageResult & { error?: string }
  >(response);

  if (!response.ok || !data.reply) {
    throw new Error(data.error || 'Не вдалося отримати відповідь.');
  }

  return data;
}

export async function generateKnowledgeBaseFromText(
  rawText: string
): Promise<GeneratedKnowledgeBase> {
  const response = await fetch('/api/generate-kb', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rawText }),
  });
  const data = await readApiResponseJson<
    GeneratedKnowledgeBase & { error?: string }
  >(response);

  if (!response.ok || !data.knowledgeBase) {
    throw new Error(
      data.error || 'Не вдалося згенерувати базу знань.'
    );
  }

  return {
    knowledgeBase: data.knowledgeBase,
    suggestions: data.suggestions || {},
    provider: data.provider,
    isFallback: data.isFallback,
    fallbackReason: data.fallbackReason,
  };
}

export async function sendPublicMessage(
  botId: string,
  sessionId: string,
  history: ChatMessage[],
  userMessage: string,
  messageId: string
): Promise<PublicMessageResult> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      botId: botId.trim(),
      sessionId,
      messageId,
      history: history.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      })),
      message: userMessage,
    }),
  });

  const data = await readApiResponseJson<
    PublicMessageResult & { error?: string }
  >(response);

  const humanActive =
    data.humanActive === true || data.status === 'human_active';

  if (!response.ok || (!data.reply && !data.silent && !humanActive)) {
    throw new Error(data.error || 'Не вдалося отримати відповідь.');
  }

  return humanActive
    ? { ...data, status: 'human_active', silent: true }
    : data;
}

export async function fetchPublicConversation(
  botId: string,
  sessionId: string
): Promise<{
  status: ConversationStatus;
  messages: ConversationRecord['messages'];
  visitorContact: string;
}> {
  const params = new URLSearchParams({ botId, sessionId });
  const response = await fetch(`/api/conversation-sync?${params}`);
  const data = await readApiResponseJson<{
    status?: ConversationStatus;
    messages?: ConversationRecord['messages'];
    visitorContact?: string | null;
    error?: string;
  }>(response);

  if (!response.ok || !data.status || !Array.isArray(data.messages)) {
    throw new Error(data.error || 'Не вдалося оновити стан розмови.');
  }

  return {
    status: data.status,
    messages: data.messages,
    visitorContact: data.visitorContact || '',
  };
}

export async function savePublicVisitorContact(
  botId: string,
  sessionId: string,
  contact: string
): Promise<string> {
  const response = await fetch('/api/conversation-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      botId,
      sessionId,
      action: 'save_contact',
      contact,
    }),
  });
  const data = await readApiResponseJson<{
    ok?: boolean;
    visitorContact?: string;
    error?: string;
  }>(response);

  if (!response.ok || !data.ok || typeof data.visitorContact !== 'string') {
    throw new Error(data.error || 'Не вдалося передати контакт менеджеру.');
  }

  return data.visitorContact;
}

export async function requestPublicManager(
  botId: string,
  sessionId: string
): Promise<{ status: ConversationStatus; messages: ConversationRecord['messages'] }> {
  const response = await fetch('/api/conversation-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ botId, sessionId, action: 'escalate' }),
  });
  const data = await readApiResponseJson<{
    status?: ConversationStatus;
    messages?: ConversationRecord['messages'];
    error?: string;
  }>(response);

  if (!response.ok || !data.status || !Array.isArray(data.messages)) {
    throw new Error(data.error || 'Не вдалося викликати менеджера.');
  }

  return { status: data.status, messages: data.messages };
}

export async function fetchManagerConversations(): Promise<ConversationRecord[]> {
  const response = await fetch('/api/conversations', {
    credentials: 'include',
  });
  const data = await readApiResponseJson<{
    conversations?: ConversationRecord[];
    error?: string;
  }>(response);

  if (!response.ok || !Array.isArray(data.conversations)) {
    throw new Error(data.error || 'Не вдалося завантажити діалоги.');
  }

  return data.conversations;
}

export async function postManagerConversationAction(
  conversationId: string,
  action: 'reply' | 'release' | 'escalate',
  message?: string
): Promise<ConversationRecord> {
  const response = await fetch('/api/conversations', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversationId, action, message }),
  });
  const data = await readApiResponseJson<{
    conversation?: ConversationRecord;
    error?: string;
  }>(response);

  if (!response.ok || !data.conversation) {
    throw new Error(data.error || 'Не вдалося оновити діалог.');
  }

  return data.conversation;
}