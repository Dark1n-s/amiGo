export interface ServiceItem {
  id: string;
  name: string;
  price: string;
  duration: string;
  description: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'manager';
  text: string;
  timestamp: string;
  provider?: 'groq' | 'gemini';
  isFallback?: boolean;
  fallbackReason?: string;
}

export interface KnowledgeBase {
  companyName: string;
  industry: string;
  workingHours: string;
  contacts: string;
  services: ServiceItem[];
  faq: FaqItem[];
  customRules: string;
}

export interface WidgetConfig {
  accentColor: string;
  position: 'bottom-right' | 'bottom-left';
  launcherGreeting: string;
  logoUrl?: string;
}

export interface BotConfig {
  id: string;
  publishedId?: string;
  botName: string;
  telegramChatId?: string;
  widgetConfig?: WidgetConfig;
  assistantPersonaName: string;
  tone: 'friendly' | 'formal' | 'concise';
  welcomeMessage: string;
  model: string;
  modelConfigVersion?: number;
  knowledgeBase: KnowledgeBase;
  messages: ChatMessage[];
}

export interface PublicBotProfile {
  id: string;
  botName: string;
  assistantPersonaName: string;
  welcomeMessage: string;
  companyName: string;
  industry: string;
  workingHours: string;
  widgetConfig?: WidgetConfig;
}