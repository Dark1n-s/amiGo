const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}\$/;

export function getBotIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const id = (params.get('bot') || params.get('id') || '').trim();
  if (VALID_ID_REGEX.test(id)) {
    return id;
  }
  return null;
}

export function isEmbedMode(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get('embed') === '1';
}

export function buildPublicBotUrl(botId: string): string {
  return `${window.location.origin}/?bot=${encodeURIComponent(botId)}`;
}

export function buildEmbedWidgetCode(botId: string): string {
  return `<script src="${window.location.origin}/widget.js" data-amigo-bot="${botId}" defer></script>`;
}