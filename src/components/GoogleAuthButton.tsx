import { useEffect, useRef, useState } from 'react';
import { readApiResponseJson } from '../utils/apiResponse';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: { theme?: string; size?: string; width?: number }
          ) => void;
        };
      };
    };
  }
}

interface GoogleAuthButtonProps {
  onSuccess: (user: { id: string; email: string }) => void;
  onError?: (message: string) => void;
}

export function GoogleAuthButton({ onSuccess, onError }: GoogleAuthButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    let initialized = false;

    const tryRender = () => {
      if (initialized || !window.google?.accounts?.id || !buttonRef.current) {
        return;
      }

      initialized = true;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          setIsSubmitting(true);
          try {
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ credential: response.credential }),
            });
            const data = await readApiResponseJson<{
              user?: { id: string; email: string };
              error?: string;
            }>(res);

            if (!res.ok || !data.user) {
              onErrorRef.current?.(data.error || 'Не вдалося увійти через Google.');
              return;
            }

            onSuccessRef.current(data.user);
          } catch (error) {
            onErrorRef.current?.(
              error instanceof Error
                ? error.message
                : 'Помилка з’єднання під час авторизації.'
            );
          } finally {
            setIsSubmitting(false);
          }
        },
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: 240,
      });
    };

    tryRender();
    const intervalId = window.setInterval(tryRender, 200);
    const timeoutId = window.setTimeout(() => window.clearInterval(intervalId), 10000);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className={isSubmitting ? 'opacity-50 pointer-events-none' : ''}>
      <div ref={buttonRef} />
    </div>
  );
}