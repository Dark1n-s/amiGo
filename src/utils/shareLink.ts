import LZString from 'lz-string';
import type { BotConfig } from '../types/bot';

interface SharedBotPayload {
  botName: string;
  assistantPersonaName: string;
  tone: BotConfig['tone'];
  welcomeMessage: string;
  model: string;
  knowledgeBase: BotConfig['knowledgeBase'];
}

export function createShareUrl(bot: BotConfig): string {
  const payload: SharedBotPayload = {
    botName: bot.botName,
    assistantPersonaName: bot.assistantPersonaName,
    tone: bot.tone,
    welcomeMessage: bot.welcomeMessage,
    model: bot.model,
    knowledgeBase: bot.knowledgeBase,
  };

  const jsonString = JSON.stringify(payload);
  const compressed = LZString.compressToEncodedURIComponent(jsonString);
  const baseUrl = `${window.location.origin}${window.location.pathname}`;

  return `${baseUrl}#share=${compressed}`;
}

export function parseSharedBotFromHash(hash: string): BotConfig | null {
  if (!hash.startsWith('#share=')) {
    return null;
  }

  try {
    const compressed = hash.slice('#share='.length);
    const jsonString = LZString.decompressFromEncodedURIComponent(compressed);

    if (!jsonString) {
      return null;
    }

    const parsed = JSON.parse(jsonString) as SharedBotPayload;

    if (!parsed.knowledgeBase || !parsed.assistantPersonaName) {
      return null;
    }

    return {
      id: 'shared-client-session',
      botName: parsed.botName || 'amiGo Асистент',
      assistantPersonaName: parsed.assistantPersonaName,
      tone: parsed.tone || 'friendly',
      welcomeMessage:
        parsed.welcomeMessage ||
        `Вітаю! Я ${parsed.assistantPersonaName}. Чим можу допомогти?`,
      apiKey: '',
      model: parsed.model || 'gemini-2.5-flash',
      knowledgeBase: parsed.knowledgeBase,
      messages: [],
      createdAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}