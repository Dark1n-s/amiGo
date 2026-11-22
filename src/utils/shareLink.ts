const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

export function getBotIdFromUrl(): string | null {
  const pathMatch = window.location.pathname.match(
    /^\/c\/([a-zA-Z0-9_-]{4,64})\/*$/
  );
  if (pathMatch && VALID_ID_REGEX.test(pathMatch[1])) {
    return pathMatch[1];
  }

  const params = new URLSearchParams(window.location.search);
  const queryId = (
    params.get('botId') ||
    params.get('id') ||
    params.get('bot') ||
    ''
  ).trim();
  if (VALID_ID_REGEX.test(queryId)) {
    return queryId;
  }

  const hashMatch = window.location.hash.match(/bot=([a-zA-Z0-9_-]{4,64})/);
  if (hashMatch && VALID_ID_REGEX.test(hashMatch[1])) {
    return hashMatch[1];
  }

  return null;
}

export function isEmbedMode(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (params.get('embed') === '1') return true;
  if (window.location.hash.includes('embed=1')) return true;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function buildPublicBotUrl(botId: string): string {
  return `${window.location.origin}/c/${encodeURIComponent(botId)}`;
}

export function buildEmbedWidgetCode(botId: string): string {
  return `<script src="${window.location.origin}/widget.js" data-amigo-bot="${botId}" defer></script>`;
}