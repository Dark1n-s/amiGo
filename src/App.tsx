import { useState, useEffect } from 'react';
import { isEmbedMode } from './utils/shareLink';
import { GoogleAuthButton } from './components/GoogleAuthButton';
import {
  MessageSquare,
  Settings2,
  Sparkles,
  Globe,
  Copy,
  Check,
  ExternalLink,
  X,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Code2,
  MessagesSquare,
  Menu,
} from 'lucide-react';
import type { BotConfig } from './types/bot';
import { createDefaultBot } from './data/defaultBot';
import { Sidebar } from './components/Sidebar';
import { BotEditor } from './components/BotEditor';
import { ChatArea } from './components/ChatArea';
import { LandingPage } from './components/LandingPage';
import { PublicChatPage } from './components/PublicChatPage';
import {
  buildEmbedWidgetCode,
  buildPublicBotUrl,
  getBotIdFromUrl,
} from './utils/shareLink';
import {
  fetchTelegramConnectionInfo,
  fetchManagerConversations,
  publishBotToKv,
} from './services/geminiApi';
import { LiveInboxModal } from './components/LiveInboxModal';
import type { ConversationRecord } from './types/conversations';
import { readApiResponseJson } from './utils/apiResponse';

const STORAGE_KEY = 'amigo_bots_data_v1';
const STUDIO_INBOX_LINK_STORAGE_KEY = 'amigo_studio_inbox_link_v1';

interface StudioInboxDeepLink {
  botId?: string;
  tab?: 'inbox';
  conversationId?: string;
}

function getInitialStudioInboxDeepLink(): StudioInboxDeepLink | null {
  const params = new URLSearchParams(window.location.search);
  const tab: 'inbox' | undefined =
    params.get('tab') === 'inbox' ? 'inbox' : undefined;
  const botId = params.get('botId')?.trim() || undefined;
  const conversationId = params.get('conversationId')?.trim() || undefined;
  if (tab || conversationId) {
    const deepLink = { botId, tab, conversationId };
    sessionStorage.setItem(
      STUDIO_INBOX_LINK_STORAGE_KEY,
      JSON.stringify(deepLink)
    );
    return deepLink;
  }

  try {
    const saved = sessionStorage.getItem(STUDIO_INBOX_LINK_STORAGE_KEY);
    if (!saved) {
      return null;
    }
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const value = parsed as Record<string, unknown>;
    return {
      ...(typeof value.botId === 'string' ? { botId: value.botId } : {}),
      ...(value.tab === 'inbox' ? { tab: 'inbox' as const } : {}),
      ...(typeof value.conversationId === 'string'
        ? { conversationId: value.conversationId }
        : {}),
    };
  } catch {
    return null;
  }
}

function normalizeBot(raw: Partial<BotConfig>, index: number): BotConfig {
  const fallback = createDefaultBot(`amiGo #${index + 1}`);
  return {
    ...fallback,
    ...raw,
    model:
      !raw.model ||
      (raw.model === 'llama-3.1-8b-instant' && raw.modelConfigVersion !== 2) ||
      raw.model.startsWith('grok-') ||
      raw.model.startsWith('gemini-')
        ? 'llama-3.3-70b-versatile'
        : raw.model,
    modelConfigVersion: 2,
    id: raw.id || raw.publishedId || `bot_${crypto.randomUUID().slice(0, 8)}`,
    knowledgeBase: {
      ...fallback.knowledgeBase,
      ...(raw.knowledgeBase || {}),
    },
    messages: Array.isArray(raw.messages) ? raw.messages : fallback.messages,
  };
}

function normalizeBotsList(rawList: Partial<BotConfig>[]): BotConfig[] {
  const seenIds = new Set<string>();
  return rawList.map((raw, index) => {
    const normalized = normalizeBot(raw, index);
    let uniqueId = normalized.id;
    if (seenIds.has(uniqueId)) {
      uniqueId = `bot_${crypto.randomUUID().slice(0, 8)}`;
    }
    seenIds.add(uniqueId);
    return { ...normalized, id: uniqueId };
  });
}

function sortConversations(
  conversations: ConversationRecord[]
): ConversationRecord[] {
  const priority: Record<ConversationRecord['status'], number> = {
    needs_human: 0,
    human_active: 1,
    bot: 2,
  };
  return [...conversations].sort(
    (first, second) =>
      priority[first.status] - priority[second.status] ||
      second.updated_at - first.updated_at
  );
}

export function App() {
  const [studioInboxDeepLink, setStudioInboxDeepLink] =
    useState<StudioInboxDeepLink | null>(getInitialStudioInboxDeepLink);
  const [publicBotId, setPublicBotId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('tab') === 'inbox'
      ? null
      : getBotIdFromUrl()
  );

  const [bots, setBots] = useState<BotConfig[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizeBotsList(parsed);
        }
      }
    } catch {
      return [createDefaultBot()];
    }
    return [createDefaultBot()];
  });

  const [showLanding, setShowLanding] = useState<boolean>(
    () => !studioInboxDeepLink
  );
  const [activeBotId, setActiveBotId] = useState<string>(() => bots[0].id);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(
    () => window.innerWidth >= 768
  );
  const [activeTab, setActiveTab] = useState<'chat' | 'builder'>('chat');

  const [isPublishModalOpen, setIsPublishModalOpen] = useState<boolean>(false);
  const [botPendingDelete, setBotPendingDelete] = useState<BotConfig | null>(
    null
  );
  const [deleteConfirmName, setDeleteConfirmName] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [embedCopied, setEmbedCopied] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [userBotsLoaded, setUserBotsLoaded] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [initialConversationId, setInitialConversationId] = useState<
    string | undefined
  >(undefined);

  const loadUserBots = async () => {
    setApiError(null);
    try {
      const res = await fetch('/api/my-bots', { credentials: 'include' });
      const data = await readApiResponseJson<{
        bots?: Partial<BotConfig>[];
        error?: string;
      }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Не вдалося завантажити ботів.');
      }
      if (Array.isArray(data.bots) && data.bots.length > 0) {
        const normalized = normalizeBotsList(data.bots);
        setBots(normalized);
        setActiveBotId(normalized[0].id);
      }
    } catch (error) {
      setApiError(
        error instanceof Error ? error.message : 'Не вдалося завантажити ботів.'
      );
    } finally {
      setUserBotsLoaded(true);
    }
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bots));
  }, [bots]);

  useEffect(() => {
    const isPublicRoute =
      window.location.pathname.startsWith('/c/') ||
      new URLSearchParams(window.location.search).has('embed');

    if (isPublicRoute) {
      setAuthLoading(false);
      return;
    }

    (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (!res.ok) return;
        const data = await readApiResponseJson<{
          user?: { id: string; email: string } | null;
        }>(res);
        if (data.user) {
          setCurrentUser(data.user);
          await loadUserBots();
        }
      } catch (error) {
        setApiError(
          error instanceof Error
            ? error.message
            : 'Не вдалося перевірити авторизацію.'
        );
      } finally {
        setAuthLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!currentUser || !userBotsLoaded || !studioInboxDeepLink) {
      return;
    }

    const matchingBot = studioInboxDeepLink.botId
      ? bots.find(
          (bot) =>
            bot.id === studioInboxDeepLink.botId ||
            bot.publishedId === studioInboxDeepLink.botId
        )
      : undefined;
    if (matchingBot) {
      setActiveBotId(matchingBot.id);
    }
    if (studioInboxDeepLink.tab === 'inbox') {
      setActiveTab('chat');
      setIsInboxOpen(true);
      setInitialConversationId(studioInboxDeepLink.conversationId);
    }
    setShowLanding(false);

    const url = new URL(window.location.href);
    url.searchParams.delete('botId');
    url.searchParams.delete('tab');
    url.searchParams.delete('conversationId');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    sessionStorage.removeItem(STUDIO_INBOX_LINK_STORAGE_KEY);
    setStudioInboxDeepLink(null);
  }, [currentUser, userBotsLoaded, studioInboxDeepLink, bots]);

  useEffect(() => {
    if (!currentUser) return;

    let isMounted = true;
    let isLoadingConversations = false;
    const loadConversations = async () => {
      if (isLoadingConversations) return;
      isLoadingConversations = true;
      try {
        const loaded = await fetchManagerConversations();
        if (isMounted) {
          setConversations((previous) => {
            const previousById = new Map(
              previous.map((conversation) => [conversation.id, conversation])
            );
            return sortConversations(
              loaded.map((conversation) => {
                const current = previousById.get(conversation.id);
                return current && current.updated_at > conversation.updated_at
                  ? current
                  : conversation;
              })
            );
          });
          setInboxError(null);
        }
      } catch (err) {
        if (isMounted) {
          setInboxError(
            err instanceof Error
              ? err.message
              : 'Не вдалося завантажити діалоги.'
          );
        }
      } finally {
        isLoadingConversations = false;
      }
    };

    void loadConversations();
    const intervalId = window.setInterval(
      () => void loadConversations(),
      5000
    );
    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [currentUser]);

  const safeBots = bots.length > 0 ? bots : [createDefaultBot()];
  const activeBot = safeBots.find((b) => b.id === activeBotId) || safeBots[0];
  const embedMode = isEmbedMode();
  const escalationCounts = conversations.reduce<Record<string, number>>(
    (counts, conversation) => {
      if (conversation.status === 'needs_human') {
        counts[conversation.bot_id] = (counts[conversation.bot_id] || 0) + 1;
      }
      return counts;
    },
    {}
  );
  const needsHumanCount = conversations.filter(
    (conversation) => conversation.status === 'needs_human'
  ).length;

  if (publicBotId || embedMode) {
    return (
      <PublicChatPage
        botId={publicBotId || ''}
        onSwitchToStudio={() => {
          window.history.replaceState(null, '', '/');
          setPublicBotId(null);
          setShowLanding(true);
        }}
      />
    );
  }

  const handleStartApp = (initialTab: 'chat' | 'builder') => {
    setActiveTab(initialTab);
    setShowLanding(false);
  };

  const handleCreateBot = () => {
    const maxNumber = safeBots.reduce((max, bot) => {
      const match = bot.botName.match(/(?:#|№\s*)(\d+)/);
      const num = match ? parseInt(match[1], 10) : 1;
      return Math.max(max, num);
    }, safeBots.length);

    const baseBot = createDefaultBot(`amiGo #${maxNumber + 1}`);
    const hasDuplicateId =
      !baseBot.id || safeBots.some((b) => b.id === baseBot.id);

    const newBot: BotConfig = {
      ...baseBot,
      id: hasDuplicateId ? `bot_${crypto.randomUUID().slice(0, 8)}` : baseBot.id,
    };

    setBots((prev) => [...prev, newBot]);
    setActiveBotId(newBot.id);
    setActiveTab('builder');
  };

  const handleConversationUpdate = (updated: ConversationRecord) => {
    setConversations((previous) => {
      const exists = previous.some(
        (conversation) => conversation.id === updated.id
      );
      return sortConversations(
        exists
          ? previous.map((conversation) =>
              conversation.id === updated.id ? updated : conversation
            )
          : [updated, ...previous]
      );
    });
  };

  const handleDeleteCloudBot = async (publishedId: string) => {
    try {
      await fetch(`/api/my-bots?id=${encodeURIComponent(publishedId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
    } catch {
    }
  };

  const handleDeleteBot = (idToDelete: string) => {
    if (safeBots.length <= 1) return;

    const targetBot = safeBots.find((bot) => bot.id === idToDelete);
    if (!targetBot) return;

    setBotPendingDelete(targetBot);
    setDeleteConfirmName('');
  };

  const handleConfirmDeleteBot = () => {
    if (
      !botPendingDelete ||
      safeBots.length <= 1 ||
      deleteConfirmName.trim() !== botPendingDelete.botName.trim()
    ) {
      return;
    }

    const targetIndex = safeBots.findIndex(
      (bot) => bot.id === botPendingDelete.id
    );
    if (targetIndex === -1) {
      setBotPendingDelete(null);
      setDeleteConfirmName('');
      return;
    }

    if (currentUser && botPendingDelete.publishedId) {
      void handleDeleteCloudBot(botPendingDelete.publishedId);
    }

    const filtered = safeBots.filter((bot) => bot.id !== botPendingDelete.id);
    const updatedBots = filtered.length > 0 ? filtered : [createDefaultBot()];

    setBots(updatedBots);

    if (
      activeBotId === botPendingDelete.id ||
      !updatedBots.some((bot) => bot.id === activeBotId)
    ) {
      const nextIndex = Math.min(
        Math.max(targetIndex, 0),
        updatedBots.length - 1
      );
      setActiveBotId(updatedBots[nextIndex].id);
    }

    setBotPendingDelete(null);
    setDeleteConfirmName('');
  };

  const handleCancelDeleteBot = () => {
    setBotPendingDelete(null);
    setDeleteConfirmName('');
  };

  const handleUpdateBot = (updatedBot: BotConfig) => {
    setBots((prev) =>
      prev.map((bot) => (bot.id === updatedBot.id ? updatedBot : bot))
    );
  };

  const handleRefreshTelegramStatus = async (botId: string) => {
    return fetchTelegramConnectionInfo(botId);
  };

  const handleSaveTelegram = async (updatedBot: BotConfig) => {
    const publishedId = await publishBotToKv(updatedBot);
    handleUpdateBot({ ...updatedBot, publishedId });
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      const fallbackBot = createDefaultBot();
      setCurrentUser(null);
      setConversations([]);
      setIsInboxOpen(false);
      setInboxError(null);
      setBots([fallbackBot]);
      setActiveBotId(fallbackBot.id);
    }
  };

  const handlePublishBot = async (botToPublish: BotConfig) => {
    setIsPublishing(true);
    setPublishError(null);
    setLinkCopied(false);
    setEmbedCopied(false);

    try {
      const assignedId = await publishBotToKv(botToPublish);
      handleUpdateBot({
        ...botToPublish,
        publishedId: assignedId,
      });
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : 'Не вдалося опублікувати бота.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handleOpenPublishModal = () => {
    setIsPublishModalOpen(true);
    handlePublishBot(activeBot);
  };

  const publishedClientUrl = activeBot.publishedId
    ? buildPublicBotUrl(activeBot.publishedId)
    : '';

  const embedWidgetCode = activeBot.publishedId
    ? buildEmbedWidgetCode(activeBot.publishedId)
    : '';

  const handleCopyPublishLink = async () => {
    if (!publishedClientUrl) return;
    await navigator.clipboard.writeText(publishedClientUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleCopyEmbedCode = async () => {
    if (!embedWidgetCode) return;
    await navigator.clipboard.writeText(embedWidgetCode);
    setEmbedCopied(true);
    setTimeout(() => setEmbedCopied(false), 2000);
  };

  if (showLanding) {
    return <LandingPage onStart={handleStartApp} />;
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-[#F7F7F5] text-[#141413]">
      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Закрити меню"
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs md:hidden"
        />
      )}
      <Sidebar
        bots={safeBots}
        escalationCounts={escalationCounts}
        activeBotId={activeBot.id}
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen((prev) => !prev)}
        onSelectBot={(id) => {
          setActiveBotId(id);
          setIsSidebarOpen(false);
        }}
        onCreateBot={handleCreateBot}
        onDeleteBot={handleDeleteBot}
        onGoHome={() => setShowLanding(true)}
      />

      <main className="animate-fade-up flex min-w-0 flex-1 flex-col">
        {apiError && (
          <div
            role="alert"
            className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-950"
          >
            {apiError}
          </div>
        )}
        <header className="z-10 flex shrink-0 flex-col border-b border-[#DCDCD6] bg-white md:h-14 md:flex-row md:items-center md:justify-between md:gap-3 md:px-4">
          <div className="flex min-h-14 min-w-0 items-center justify-between gap-2 px-3 md:px-0">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                aria-label="Відкрити меню"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-[#DCDCD6] bg-white text-[#141413] hover:bg-[#F1F0EC] md:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <h1 className="min-w-0 truncate text-sm font-semibold tracking-[-0.02em] text-[#141413]">
                    {activeBot.botName}
                  </h1>
                  <span
                    title={activeBot.model}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[#DCDCD6] bg-[#F7F7F5] px-2 py-1 font-mono text-[9px] text-[#52524E]"
                  >
                    <Sparkles className="h-3 w-3 text-[#2563EB]" />
                    <span className="hidden sm:inline">{activeBot.model}</span>
                    <span className="sm:hidden">AI</span>
                  </span>
                </div>
                <p className="hidden truncate text-[10px] text-[#52524E] sm:block">
                  {activeBot.knowledgeBase?.companyName || 'Компанія не вказана'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenPublishModal}
              className="studio-primary-button inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Опублікувати</span>
            </button>
          </div>

          <div className="hidden min-w-0 items-center gap-2 md:flex">
            <div className="flex items-center gap-0.5 rounded-lg border border-[#DCDCD6] bg-[#F7F7F5] p-1">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-white text-[#141413] shadow-sm'
                    : 'text-[#52524E] hover:text-[#141413]'
                }`}
                aria-pressed={activeTab === 'chat'}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Тест чату</span>
              </button>

              <button
                onClick={() => setActiveTab('builder')}
                className={`flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'builder'
                    ? 'bg-white text-[#141413] shadow-sm'
                    : 'text-[#52524E] hover:text-[#141413]'
                }`}
                aria-pressed={activeTab === 'builder'}
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Конструктор</span>
              </button>
              {currentUser && (
                <button
                  type="button"
                  onClick={() => setIsInboxOpen(true)}
                  aria-pressed={isInboxOpen}
                  className={`relative flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    isInboxOpen
                      ? 'bg-white text-[#141413] shadow-sm'
                      : 'text-[#52524E] hover:text-[#141413]'
                  }`}
                >
                  <MessagesSquare className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>Діалоги клієнтів</span>
                  {needsHumanCount > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[9px] font-bold text-white">
                      {needsHumanCount}
                    </span>
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 border-l border-[#DCDCD6] pl-2">
              {authLoading ? (
                <span className="hidden text-[10px] text-[#777772] sm:inline">Перевірка...</span>
              ) : currentUser ? (
                <div className="flex items-center gap-2.5">
                  <span className="hidden max-w-[150px] truncate rounded-full bg-[#F0EFEA] px-2.5 py-1.5 text-[10px] text-[#5C5C58] lg:inline">
                    {currentUser.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-2 py-1.5 text-[10px] font-semibold text-[#5C5C58] transition-colors hover:bg-[#F0EFEA] hover:text-[#141413]"
                  >
                    Вийти
                  </button>
                </div>
              ) : (
                <GoogleAuthButton
                  onSuccess={(user) => {
                    setCurrentUser(user);
                    void loadUserBots();
                  }}
                />
              )}
            </div>
          </div>
          <nav className="flex min-h-14 items-center gap-1.5 overflow-x-auto border-t border-[#DCDCD6] px-3 py-2 md:hidden">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              aria-pressed={activeTab === 'chat'}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold ${
                activeTab === 'chat'
                  ? 'border-[#141413] bg-[#141413] text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              Тест чату
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              aria-pressed={activeTab === 'builder'}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold ${
                activeTab === 'builder'
                  ? 'border-[#141413] bg-[#141413] text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              <Settings2 className="h-4 w-4" />
              Конструктор
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => setIsInboxOpen(true)}
                aria-pressed={isInboxOpen}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold ${
                  isInboxOpen
                    ? 'border-[#141413] bg-[#141413] text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <MessagesSquare className="h-4 w-4" />
                Діалоги
                {needsHumanCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] text-white">
                    {needsHumanCount}
                  </span>
                )}
              </button>
            )}
            <div className="ml-auto shrink-0 border-l border-[#DCDCD6] pl-2">
              {authLoading ? (
                <span className="whitespace-nowrap px-2 text-[10px] text-[#52524E]">Перевірка...</span>
              ) : currentUser ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-10 whitespace-nowrap rounded-full border border-[#DCDCD6] bg-white px-4 py-2 text-xs font-semibold text-[#141413]"
                >
                  Вийти
                </button>
              ) : (
                <GoogleAuthButton
                  onSuccess={(user) => {
                    setCurrentUser(user);
                    void loadUserBots();
                  }}
                />
              )}
            </div>
          </nav>
        </header>

        {activeTab === 'chat' ? (
          <div className="flex-1 overflow-hidden flex flex-col">
            <ChatArea
              studioBot={activeBot}
              personaName={activeBot.assistantPersonaName}
              welcomeMessage={activeBot.welcomeMessage}
              messages={activeBot.messages}
              onUpdateMessages={(newMessages) =>
                handleUpdateBot({ ...activeBot, messages: newMessages })
              }
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#F7F7F5] p-4 sm:p-6">
            <BotEditor
              bot={activeBot}
              onUpdateBot={handleUpdateBot}
              onRefreshTelegram={handleRefreshTelegramStatus}
              onSaveTelegram={handleSaveTelegram}
            />
          </div>
        )}
      </main>

      {isInboxOpen && currentUser && (
        <LiveInboxModal
          bots={safeBots}
          conversations={conversations}
          error={inboxError}
          initialConversationId={initialConversationId}
          onClose={() => setIsInboxOpen(false)}
          onConversationUpdate={handleConversationUpdate}
        />
      )}
      {isPublishModalOpen && (
        <div
          onClick={() => setIsPublishModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="daylight-modal w-[calc(100vw-2rem)] max-h-[88dvh] max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-[#E4E4E0] bg-white p-4 shadow-2xl animate-message-in sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25 flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 text-base font-bold text-[#f7f4ee]">
                      Клієнтський портал та віджет
                    </h2>
                    {!isPublishing && !publishError && publishedClientUrl && (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7fa885] animate-pulse" />
                        Cloudflare KV
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-stone-400">
                    Інтеграція для «
                    {activeBot.knowledgeBase?.companyName || activeBot.botName}»
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="min-h-10 min-w-10 shrink-0 rounded-lg p-1.5 text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                База знань зберігається виключно на сервері. У посилання та код
                віджета передається лише короткий код — клієнт не бачить JSON.
              </span>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Переконайтеся, що в базі знань немає паролів, токенів чи закритих
                персональних даних.
              </span>
            </div>

            {isPublishing ? (
              <div className="py-6 flex items-center justify-center gap-2.5 text-sm text-[#dfc296]">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Синхронізація бази знань із Cloudflare KV...</span>
              </div>
            ) : publishError ? (
              <div className="space-y-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-950">
                <div>{publishError}</div>
                <button
                  type="button"
                  onClick={() => handlePublishBot(activeBot)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-rose-600 px-3 py-1.5 font-medium text-white transition-colors hover:bg-rose-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Спробувати ще раз</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-stone-300">
                    1. Пряме посилання на чат (для соцмереж та месенджерів)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      readOnly
                      value={publishedClientUrl}
                      className="w-full min-w-0 flex-1 bg-[#0e0d0c] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#dfc296] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyPublishLink}
                      className="studio-secondary-button flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold sm:w-auto"
                    >
                      {linkCopied ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Готово</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Копіювати</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-stone-300">
                    <Code2 className="w-3.5 h-3.5 text-[#dfc296]" />
                    <span>
                      2. Віджет для сайту (вставте перед закриваючим тегом{' '}
                      <code className="text-[#dfc296]">&lt;/body&gt;</code>)
                    </span>
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      readOnly
                      value={embedWidgetCode}
                      className="w-full min-w-0 flex-1 bg-[#0e0d0c] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#98b89c] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyEmbedCode}
                      className="studio-secondary-button flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold sm:w-auto"
                    >
                      {embedCopied ? (
                        <>
                          <Check className="w-4 h-4 text-[#98b89c]" />
                          <span>Готово</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Код</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col justify-between gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-center">
              <span className="text-xs text-stone-500">
                Зміни в конструкторі оновлюються миттєво
              </span>
              {publishedClientUrl && (
                <a
                  href={publishedClientUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
                >
                  <span>Відкрити портал клієнта</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
      {botPendingDelete && (
        <div
          onClick={handleCancelDeleteBot}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-bot-title"
            onClick={(event) => event.stopPropagation()}
            className="daylight-modal w-[calc(100vw-2rem)] max-h-[88dvh] max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-[#E4E4E0] bg-white p-4 shadow-2xl animate-message-in sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h2
                id="delete-bot-title"
                className="min-w-0 text-base font-bold text-[#141413]"
              >
                Видалити бота назавжди?
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-stone-300">
              Цю дію неможливо скасувати. Буде назавжди видалено конфігурацію
              бота, базу знань, публічне посилання на чат і вбудований віджет.
            </p>

            <div className="p-3.5 rounded-2xl bg-[#dfc296]/10 border border-[#dfc296]/20">
              <span className="block text-xs text-stone-400 mb-1">
                Назва бота
              </span>
              <span className="text-sm font-semibold text-[#dfc296] break-words">
                {botPendingDelete.botName}
              </span>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="delete-bot-confirm-name"
                className="block text-xs font-medium text-stone-300"
              >
                Введіть точну назву бота для підтвердження
              </label>
              <input
                id="delete-bot-confirm-name"
                type="text"
                autoComplete="off"
                value={deleteConfirmName}
                onChange={(event) => setDeleteConfirmName(event.target.value)}
                placeholder={botPendingDelete.botName}
                className="w-full min-w-0 bg-[#0e0d0c] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#f7f4ee] placeholder:text-stone-600 focus:outline-none focus:border-[#dfc296]/50"
              />
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleCancelDeleteBot}
                className="studio-secondary-button min-h-11 rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Скасувати
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBot}
                disabled={
                  deleteConfirmName.trim() !== botPendingDelete.botName.trim()
                }
                className="studio-danger-button min-h-11 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Видалити назавжди
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;