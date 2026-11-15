const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

export function getBotIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const id = (params.get('bot') || params.get('id') || '').trim();
  if (VALID_ID_REGEX.test(id)) {
    return id;
  }
  return null;
}

export function buildPublicBotUrl(botId: string): string {
  return `${window.location.origin}/?bot=${encodeURIComponent(botId)}`;
}