import { useState } from 'react';
import { Building2, Clock, Sparkles } from 'lucide-react';
import type { BotConfig } from '../types/bot';
import { ChatArea } from './ChatArea';
import { AppBackground } from './AppBackground';

interface PublicChatPageProps {
  initialBot: BotConfig;
  onSwitchToStudio: () => void;
}

export function PublicChatPage({
  initialBot,
  onSwitchToStudio,
}: PublicChatPageProps) {
  const [clientBot, setClientBot] = useState<BotConfig>(initialBot);

  return (
    <div className="relative h-screen bg-[#090908] text-[#f3efe6] flex flex-col overflow-hidden selection:bg-[#dfc296]/30 selection:text-[#f7f4ee]">
      <AppBackground variant="studio" />

      <header className="relative z-10 border-b border-white/10 bg-[#0d0c0b]/85 backdrop-blur-xl px-6 py-3.5 shrink-0">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-bold text-[#f7f4ee] truncate">
                {clientBot.knowledgeBase.companyName || clientBot.botName}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
                Консультант {clientBot.assistantPersonaName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-400 mt-0.5">
              {clientBot.knowledgeBase.industry && (
                <span className="flex items-center gap-1 truncate">
                  <Building2 className="w-3.5 h-3.5 text-[#dfc296]" />
                  {clientBot.knowledgeBase.industry}
                </span>
              )}
              {clientBot.knowledgeBase.workingHours && (
                <span className="hidden md:flex items-center gap-1 truncate">
                  <Clock className="w-3.5 h-3.5 text-[#98b89c]" />
                  {clientBot.knowledgeBase.workingHours}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToStudio}
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-stone-300 hover:text-white border border-white/10 transition-all shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#dfc296]" />
            <span className="hidden sm:inline">Створено в amiGo</span>
            <span className="sm:hidden">amiGo</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 overflow-hidden flex flex-col">
        <ChatArea
          bot={clientBot}
          onUpdateBot={setClientBot}
          isPublicMode={true}
        />
      </main>
    </div>
  );
}