interface TelegramEnv {
  TELEGRAM_BOT_TOKEN?: string;
}

interface EscalationTelegramAlertParams {
  chatId?: string;
  botName: string;
  botId: string;
  reason: string;
  lastMessage: string;
  originUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

  const lastMessage =
    params.lastMessage.length > 500
      ? `${params.lastMessage.slice(0, 500)}…`
      : params.lastMessage;
  const chatUrl = `${params.originUrl}/?botId=${encodeURIComponent(params.botId)}`;
  const text = [
    '<b>Потрібна допомога менеджера</b>',
    `<b>Бот:</b> ${escapeHtml(params.botName)}`,
    `<b>Причина:</b> ${escapeHtml(params.reason)}`,
    `<b>Повідомлення клієнта:</b> ${escapeHtml(lastMessage)}`,
    `<a href="${escapeHtml(chatUrl)}">Відкрити чат у студії</a>`,
  ].join('\n');

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        parse_mode: 'HTML',
        text,
      }),
    });
  } catch {
    return;
  }
}
