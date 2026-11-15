export interface ServiceItem
{
    id:string;
    name:string;
    price:string;
    duration:string;
    description:string;
}

export interface FaqItem
{
    id:string;
    question:string;
    answer:string;
}

export interface BotKnowledgeBase
{
    companyName:string;
    industry:string;
    workingHours:string;
    contacts:string;
    services: ServiceItem[];
    faq: FaqItem[];
    customRules: string;
}

export interface ChatMessage
{
    id:string;
    role: 'user' | 'model';
    text: string;
    timestamp:string;
}

export interface BotConfig
{
    id:string;
    botName:string;
    assistantPersonaName: string;
    tone: 'friendly' | 'formal' | 'concise';
    welcomeMessage: string;
    apiKey:string;
    model: string;
    knowledgeBase: BotKnowledgeBase;
    messages: ChatMessage[];
    createdAt: string;
}