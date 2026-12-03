export type ConversationStatus = 'bot' | 'needs_human' | 'human_active';

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'manager';
  text: string;
  timestamp: number;
  provider?: 'groq' | 'gemini';
  isFallback?: boolean;
  fallbackReason?: string;
}

export interface ConversationRecord {
  id: string;
  bot_id: string;
  owner_id: string;
  visitor_label: string;
  visitorContact: string | null;
  status: ConversationStatus;
  escalation_reason: string | null;
  messages: ConversationMessage[];
  updated_at: number;
}
