export function getBotIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('bot')?.trim() || '';
  if (/^[a-z0-9]{6,12}$/.test(id)) {
    return id;
  }
  return null;
}

export function buildPublicBotUrl(botId: string): string {
  return `${window.location.origin}/?bot=${encodeURIComponent(botId)}`;
}