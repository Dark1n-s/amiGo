import { Plus, Trash2, PanelLeftClose, PanelLeftOpen, Cloud } from 'lucide-react';
import type { BotConfig } from '../types/bot';
import { BrandLogo } from './BrandLogo';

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
      className={`relative z-20 flex shrink-0 flex-col border-r border-[#E4E4E0] bg-[#FBFBF9] transition-all duration-200 ${
        isOpen ? 'w-64' : 'w-16'
      }`}
    >
      <div className="flex h-14 items-center justify-between border-b border-[#E4E4E0] px-4">
        {isOpen && (
          <button
            type="button"
            onClick={onGoHome}
            title="Повернутися на головну"
            className="flex items-center gap-2 overflow-hidden text-base font-display font-semibold tracking-[-0.06em] text-[#141413]"
          >
              <BrandLogo size="xs" decorative />
            amiGo
          </button>
        )}
        <button
          type="button"
          onClick={onToggle}
          title={isOpen ? 'Згорнути панель' : 'Розгорнути панель'}
          aria-label={isOpen ? 'Згорнути панель' : 'Розгорнути панель'}
          className={`rounded-lg p-2 text-[#777772] transition-colors hover:bg-[#F0EFEA] hover:text-[#141413] ${
            !isOpen ? 'mx-auto' : ''
          }`}
        >
          {isOpen ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="p-3">
        <button
          type="button"
          onClick={onCreateBot}
          title="Створити нового бота"
          className={`flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] ${
            !isOpen ? 'px-0' : ''
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {isOpen && <span className="truncate">Створити бота</span>}
        </button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-3">
        {isOpen && (
          <div className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A8A84]">
            Ваші боти <span className="ml-1 font-mono">{bots.length}</span>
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
              className={`group relative flex cursor-pointer items-center justify-between rounded-xl border-l-2 px-2.5 py-2.5 transition-colors ${
                isActive
                  ? 'border-l-[#2563EB] bg-[#EEF4FF] text-[#141413]'
                  : 'border-l-transparent text-[#5C5C58] hover:bg-[#F0EFEA]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                    isActive
                      ? 'bg-white text-[#2563EB] shadow-sm'
                      : 'bg-[#F0EFEA] text-[#5C5C58]'
                  }`}
                >
                  {bot.assistantPersonaName.charAt(0).toUpperCase() || 'A'}
                </div>
                {isOpen && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{bot.botName}</div>
                    <div className="truncate text-xs text-[#8A8A84]">
                      {bot.knowledgeBase.companyName || 'Без компанії'}
                    </div>
                  </div>
                )}
              </div>
              {escalationCount > 0 && (
                <span
                  title="Потрібна увага менеджера"
                  aria-label={`Потрібна реальна людина: ${escalationCount}`}
                  className="ml-2 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#FFF2E5] px-1 text-[10px] font-bold text-[#B45309]"
                >
                  {escalationCount}
                </span>
              )}
              {isOpen && bots.length > 1 && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDeleteBot(bot.id);
                  }}
                  title="Видалити бота"
                  aria-label={`Видалити ${bot.botName}`}
                  className="ml-1 rounded-md p-1.5 text-[#8A8A84] opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {isOpen && (
        <div className="border-t border-[#E4E4E0] p-3">
          <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-xs text-[#5C5C58]">
            <Cloud className="h-4 w-4 text-[#2563EB]" />
            <div>
              <p className="font-semibold text-[#141413]">amiGo Cloud</p>
              <p className="mt-0.5 font-mono text-[9px] text-[#8A8A84]">D1 + KV</p>
            </div>
            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </div>
        </div>
      )}
    </aside>
  );
}
