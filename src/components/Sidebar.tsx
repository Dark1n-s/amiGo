import { Plus, Trash2, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react';
import type { BotConfig } from '../types/bot';

interface SidebarProps {
  bots: BotConfig[];
  escalationCounts: Record<string, number>;
  activeBotId: string;
  isOpen: boolean;
  onToggle: () => void;
  onSelectBot: (id: string) => void;
  onCreateBot: () => void;
  onDeleteBot: (id: string) => void;
  onGoHome: () => void;
}

export function Sidebar({
  bots,
  escalationCounts,
  activeBotId,
  isOpen,
  onToggle,
  onSelectBot,
  onCreateBot,
  onDeleteBot,
  onGoHome,
}: SidebarProps) {
  return (
    <aside
      className={`relative z-20 bg-[#0d0c0b]/88 backdrop-blur-xl border-r border-white/10 flex flex-col transition-all duration-300 ease-out shrink-0 ${
        isOpen ? 'w-72' : 'w-16'
      }`}
    >
      <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between">
        {isOpen && (
          <div
            onClick={onGoHome}
            title="Повернутися на вступну сторінку"
            className="flex items-center gap-2 overflow-hidden cursor-pointer group"
          >
            <span className="font-extrabold text-xl tracking-tight text-[#f7f4ee] group-hover:text-[#dfc296] transition-colors">
              amiGo
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
              AI
            </span>
          </div>
        )}

        <button
          onClick={onToggle}
          title={isOpen ? 'Згорнути панель' : 'Розгорнути панель'}
          className={`p-2 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-all duration-200 cursor-pointer ${
            !isOpen ? 'mx-auto' : ''
          }`}
        >
          {isOpen ? (
            <PanelLeftClose className="w-5 h-5" />
          ) : (
            <PanelLeftOpen className="w-5 h-5" />
          )}
        </button>
      </div>

      <div className="p-3">
        <button
          onClick={onCreateBot}
          title="Створити нового бота"
          className={`w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#ebd4b0] via-[#dfc296] to-[#c7a36e] animate-gradient hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-[#12110f] font-bold py-2.5 px-3 rounded-xl shadow-lg shadow-[#dfc296]/15 transition-all duration-200 cursor-pointer ${
            !isOpen && 'px-0'
          }`}
        >
          <Plus className="w-5 h-5 shrink-0" />
          {isOpen && <span className="truncate">Створити бота</span>}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-1.5">
        {isOpen && (
          <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Ваші боти ({bots.length})
          </div>
        )}

        {bots.map((bot) => {
          const isActive = bot.id === activeBotId;
          const escalationCount =
            escalationCounts[bot.publishedId || bot.id] ||
            escalationCounts[bot.id] ||
            0;

          return (
            <div
              key={bot.id}
              onClick={() => onSelectBot(bot.id)}
              title={bot.botName}
              className={`group relative flex items-center justify-between rounded-xl px-2.5 py-2.5 cursor-pointer transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-[#dfc296]/12 via-white/[0.03] to-transparent text-[#f7f4ee] border border-[#dfc296]/35 shadow-md shadow-black/40'
                  : 'text-stone-400 hover:bg-white/5 hover:text-stone-100 border border-transparent hover:translate-x-0.5'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm font-extrabold transition-all duration-200 ${
                    isActive
                      ? 'bg-[#1a1815] text-[#dfc296] border border-[#dfc296]/45'
                      : 'bg-stone-900 text-stone-400 border border-white/5 group-hover:text-[#dfc296]'
                  }`}
                >
                  {bot.assistantPersonaName.charAt(0).toUpperCase() || 'A'}
                </div>

                {isOpen && (
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">
                      {bot.botName}
                    </div>
                    <div className="text-xs text-stone-500 truncate">
                      {bot.knowledgeBase.companyName || 'Без компанії'}
                    </div>
                  </div>
                )}
              </div>

              {escalationCount > 0 && (
                <span
                  title="Потрібна реальна людина"
                  aria-label={`Потрібна реальна людина: ${escalationCount}`}
                  className={`${
                    isOpen
                      ? 'relative flex items-center gap-1 px-1.5 py-1'
                      : 'absolute top-0 right-0 flex items-center justify-center min-w-4 h-4 px-0.5'
                  } rounded-full bg-amber-500/15 border border-amber-400/25 text-[10px] font-bold text-amber-200 shrink-0`}
                >
                  {isOpen ? (
                    <>
                      <span className="relative flex w-2 h-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 animate-ping" />
                        <span className="relative inline-flex w-2 h-2 rounded-full bg-amber-300" />
                      </span>
                      <span>{escalationCount}</span>
                    </>
                  ) : (
                    <span>{escalationCount}</span>
                  )}
                </span>
              )}

              {isOpen && bots.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteBot(bot.id);
                  }}
                  title="Видалити бота"
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-stone-400 hover:text-rose-400 hover:bg-rose-500/15 transition-all duration-200 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {isOpen && (
        <div className="p-3.5 border-t border-white/10 bg-black/30 text-xs text-stone-400 flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#7fa885]/15 text-[#98b89c] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="leading-snug">Локальне сховище браузера (без сервера)</span>
        </div>
      )}
    </aside>
  );
}