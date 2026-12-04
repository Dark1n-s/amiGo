export const EMPTY_API_RESPONSE_ERROR =
  'Сервер повернув порожню відповідь. Перевірте деплой або запустіть через wrangler pages dev.';

export async function readApiResponseJson<T>(response: Response): Promise<T> {
  const rawText = await response.text();
  if (!rawText.trim()) {
    throw new Error(EMPTY_API_RESPONSE_ERROR);
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new Error(EMPTY_API_RESPONSE_ERROR);
  }
}
