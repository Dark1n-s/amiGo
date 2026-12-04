interface TelegramEnv {
  TELEGRAM_BOT_TOKEN?: string;
}

interface EscalationTelegramAlertParams {
  chatId?: string;
  botName: string;
  companyName?: string;
  botId: string;
  conversationId: string;
  reason: string;
  lastMessage: string;
  visitorContact?: string;
  originUrl: string;
}

function cleanMessageText(value: string): string {
  return value
    .replace(/(?:https?:\/\/|www\.)[^\s<>]+/gi, '[посилання приховано]')
    .trim();
}

export async function sendEscalationTelegramAlert(
  env: TelegramEnv,
  params: EscalationTelegramAlertParams
): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = params.chatId?.trim();
  if (!token || !chatId) {
    return;
  }

  const cleanLastMessage = cleanMessageText(params.lastMessage);
  const lastMessage =
    cleanLastMessage.length > 500
      ? `${cleanLastMessage.slice(0, 500)}…`
      : cleanLastMessage;
  const companyName = cleanMessageText(params.companyName?.trim() || '');
  const botName = cleanMessageText(params.botName.trim());
  const conversationUrl =
    `${params.originUrl}/?botId=${encodeURIComponent(params.botId)}` +
    `&tab=inbox&conversationId=${encodeURIComponent(params.conversationId)}`;
  const text = [
    '🔔 Нове звернення для менеджера',
    ...(companyName ? [`Бізнес: ${companyName}`] : []),
    `Асистент: ${botName || 'amiGo'}`,
    `Причина: ${cleanMessageText(params.reason)}`,
    ...(params.visitorContact?.trim()
      ? [`Контакт: ${cleanMessageText(params.visitorContact.trim())}`]
      : []),
    `Повідомлення клієнта: ${lastMessage || '—'}`,
  ].join('\n');

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [
            [{ text: 'Відкрити діалог у студії', url: conversationUrl }],
          ],
        },
      }),
    });
  } catch {
    return;
  }
}
