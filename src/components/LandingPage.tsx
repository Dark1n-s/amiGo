import { useState, useEffect } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileJson,
  ShieldCheck,
  Layers,
  Zap,
  Check,
  Sparkles,
  Globe,
  MessageSquare,
  Cpu,
  Plus,
  Minus,
  Terminal,
  Rocket,
} from 'lucide-react';
import { AppBackground } from './AppBackground';
import { BrandLogo } from './BrandLogo';

interface LandingPageProps {
  onStart: (initialTab: 'chat' | 'builder') => void;
}

const ROLLING_PHRASES = [
  'ніколи не спить',
  'відповідає за 2 секунди',
  'знає кожну деталь прайсу',
  'не вигадує зайвого',
  'працює 24/7 без вихідних',
];

const EXTENDED_PHRASES = [...ROLLING_PHRASES, ROLLING_PHRASES[0]];

type NicheKey = 'studio' | 'clinic' | 'shop';

const NICHE_DEMOS: Record<
  NicheKey,
  {
    label: string;
    company: string;
    persona: string;
    jsonSnippet: string;
    userQuestion: string;
    botAnswer: string;
  }
> = {
  studio: {
    label: 'Веб-студія',
    company: 'Finita Studio',
    persona: 'Максим',
    jsonSnippet: `{
  "companyName": "Finita Studio",
  "services": [
    {
      "name": "Лендінг під ключ",
      "price": "від 450$",
      "duration": "5-7 робочих днів"
    }
  ],
  "customRules": "Пропонуй безкоштовний аудит макета."
}`,
    userQuestion: 'Скільки коштує лендінг і як швидко ви його зробите?',
    botAnswer:
      'Розробка лендінгу під ключ коштує від 450$ і займає 5–7 робочих днів. Якщо у вас уже є прототип або ідея — можемо провести безкоштовний аудит перед стартом.',
  },
  clinic: {
    label: 'Клініка',
    company: 'Dentis Pro',
    persona: 'Олена',
    jsonSnippet: `{
  "companyName": "Dentis Pro",
  "workingHours": "Пн-Сб: 09:00 - 20:00",
  "services": [
    {
      "name": "Професійна гігієна AirFlow",
      "price": "1 800 грн",
      "duration": "45 хв"
    }
  ]
}`,
    userQuestion: 'Чи працюєте ви у суботу і скільки коштує чистка зубів?',
    botAnswer:
      'Так, у суботу ми працюємо з 09:00 до 20:00. Професійна гігієна AirFlow коштує 1 800 грн і триває 45 хвилин.',
  },
  shop: {
    label: 'Онлайн-магазин',
    company: 'Nordic Gear',
    persona: 'Тарас',
    jsonSnippet: `{
  "companyName": "Nordic Gear",
  "faq": [
    {
      "question": "Умови доставки",
      "answer": "Нова Пошта 1-2 дні. Від 2500 грн — безкоштовно."
    }
  ],
  "customRules": "Не обіцяй знижки без промокоду."
}`,
    userQuestion: 'Якщо замовлю рюкзак за 3200 грн, доставка буде платна?',
    botAnswer:
      'Для замовлень від 2 500 грн доставка Новою Поштою безкоштовна. Відправка займає 1–2 дні.',
  },
};

const FAQ_ITEMS = [
  {
    question: 'Чи може ШІ-менеджер вигадати ціну або неіснуючу послугу?',
    answer:
      'Ні. Системна інструкція жорстко обмежує модель виключно переданим JSON-об’єктом компанії. Якщо клієнт запитує інформацію, якої немає в базі знань, бот ввічливо повідомляє про це та надає контакти живого менеджера.',
  },
  {
    question: 'Як захищений API-ключ при передачі посилання клієнтам?',
    answer:
      'Публічне посилання містить лише стиснуту конфігурацію бази знань. Усі запити від клієнтів проходять через серверний Edge-проксі (/api/chat) у Cloudflare, де ключ зберігається у зашифрованому середовищі і ніколи не потрапляє в браузер.',
  },
  {
    question: 'Чи потрібна реєстрація або зовнішня база даних?',
    answer:
      'Система побудована за принципом Local-First та Zero-Database. Ваші проєкти зберігаються локально у браузері з можливістю експорту в .json, а клієнтський портал розгортається миттєво через URL-хеш.',
  },
  {
    question: 'Чи можна підключити власний ключ Google AI Studio?',
    answer:
      'Так. У конструкторі передбачено режим BYOK (Bring Your Own Key) — ви можете вказати персональний ключ для роботи з моделлю Gemini 2.5 Pro або підвищених лімітів запитів.',
  },
];

export function LandingPage({ onStart }: LandingPageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [activeNiche, setActiveNiche] = useState<NicheKey>('studio');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsTransitioning(true);
      setActiveIndex((prev) => prev + 1);
    }, 2800);

    return () => clearInterval(interval);
  }, []);

  const handleDrumTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;

    if (activeIndex >= ROLLING_PHRASES.length) {
      setIsTransitioning(false);
      setActiveIndex(0);
    }
  };

  const scrollToDetails = () => {
    document.getElementById('metrics')?.scrollIntoView({ behavior: 'smooth' });
  };

  const currentDemo = NICHE_DEMOS[activeNiche];

  return (
    <div className="relative min-h-screen bg-[#090908] text-[#f3efe6] overflow-x-hidden selection:bg-[#dfc296]/30 selection:text-[#f7f4ee]">
      <AppBackground variant="hero" />

      <section className="relative z-10 min-h-screen w-full flex flex-col justify-between px-4 sm:px-10 lg:px-16 py-6">
        <header className="w-full max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-extrabold text-2xl tracking-tight text-[#f7f4ee]">
              amiGo
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md bg-[#dfc296]/12 text-[#dfc296] border border-[#dfc296]/25">
              AI
            </span>
          </div>

          <button
            type="button"
            onClick={() => onStart('builder')}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/[0.04] hover:bg-white/[0.09] text-stone-300 hover:text-white border border-white/10 transition-all duration-200 cursor-pointer"
          >
            Студія розробника
          </button>
        </header>

        <div className="my-auto py-6 w-full flex flex-col items-center text-center">
          <div className="relative flex flex-col items-center mb-6">
            <div className="pointer-events-none absolute top-4 w-44 h-44 rounded-full bg-[#dfc296]/15 blur-3xl" />
            <BrandLogo size="hero" className="relative z-10 -mb-2.5" />
            <div className="w-24 h-2.5 rounded-full bg-black/95 blur-[4px] -mt-1 z-10" />
            <div className="relative z-0 inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] backdrop-blur-md border border-white/10 shadow-[inset_0_1px_0_0_rgba(243,239,230,0.08)]">
              <span className="w-2 h-2 rounded-full bg-[#7fa885] animate-pulse" />
              <span className="text-xs font-medium text-stone-300 tracking-wide">
                Персональний ШІ-консультант для бізнесу
              </span>
            </div>
          </div>

          <h1 className="w-full text-[clamp(2rem,5.1vw,5.6rem)] font-extrabold tracking-tight leading-[1.1] text-[#f7f4ee]">
            <span className="block">Менеджер, який</span>

            <div className="relative w-full h-[1.95em] overflow-hidden drum-cylinder-mask select-none mt-1">
              <div
                onTransitionEnd={handleDrumTransitionEnd}
                style={{
                  transform: `translateY(calc(0.3em - ${activeIndex * 1.35}em))`,
                  transition: isTransitioning
                    ? 'transform 820ms cubic-bezier(0.22, 1.18, 0.36, 1)'
                    : 'none',
                }}
                className="w-full"
              >
                {EXTENDED_PHRASES.map((phrase, idx) => {
                  const distance = idx - activeIndex;
                  const rotateX = Math.max(-55, Math.min(55, distance * -46));
                  const isCurrent = distance === 0;

                  return (
                    <div
                      key={idx}
                      style={{
                        transform: `perspective(1000px) rotateX(${rotateX}deg) scale(${
                          isCurrent ? 1 : 0.9
                        })`,
                        opacity: isCurrent ? 1 : 0.24,
                        transition: isTransitioning
                          ? 'transform 820ms cubic-bezier(0.22, 1.18, 0.36, 1), opacity 650ms ease'
                          : 'none',
                      }}
                      className="h-[1.35em] w-full flex items-center justify-center px-2"
                    >
                      <span className="sm:whitespace-nowrap bg-gradient-to-r from-[#f3efe6] via-[#dfc296] to-[#98b89c] bg-clip-text text-transparent pb-1">
                        {phrase}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </h1>

          <div className="mt-7 sm:mt-9">
            <button
              type="button"
              onClick={() => onStart('chat')}
              className="group relative inline-flex items-center gap-3 px-10 py-4 rounded-2xl bg-gradient-to-r from-[#ebd4b0] via-[#dfc296] to-[#c7a36e] animate-gradient text-[#12110f] font-extrabold text-lg shadow-[0_0_40px_-8px_rgba(216,185,138,0.45)] hover:shadow-[0_0_55px_-5px_rgba(223,194,150,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 cursor-pointer"
            >
              <span>Спробувати</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-200" />
            </button>
          </div>
        </div>

        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={scrollToDetails}
            className="flex flex-col items-center gap-1.5 text-xs text-stone-500 hover:text-stone-300 transition-colors cursor-pointer group"
          >
            <span>Можливості та тарифи</span>
            <ChevronDown className="w-4 h-4 animate-bounce text-[#dfc296]" />
          </button>
        </div>
      </section>

      <div id="metrics" className="relative z-10 max-w-6xl mx-auto px-6 py-20 space-y-28">
        <section className="glass-card rounded-3xl p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 lg:divide-x divide-white/10">
          <div className="flex flex-col items-center text-center px-2 pt-2 sm:pt-0">
            <span className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-[#f3efe6] to-[#dfc296] bg-clip-text text-transparent">
              &lt; 2 сек
            </span>
            <span className="text-xs sm:text-sm text-stone-400 mt-1.5">
              Середній час відповіді
            </span>
          </div>

          <div className="flex flex-col items-center text-center px-2 pt-4 sm:pt-0">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#f7f4ee]">
              24 / 7
            </span>
            <span className="text-xs sm:text-sm text-stone-400 mt-1.5">
              Безперервна робота без вихідних
            </span>
          </div>

          <div className="flex flex-col items-center text-center px-2 pt-4 lg:pt-0">
            <span className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-[#98b89c] to-[#7fa885] bg-clip-text text-transparent">
              100%
            </span>
            <span className="text-xs sm:text-sm text-stone-400 mt-1.5">
              Відповідність вашому JSON
            </span>
          </div>

          <div className="flex flex-col items-center text-center px-2 pt-4 lg:pt-0">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#f7f4ee]">
              30 сек
            </span>
            <span className="text-xs sm:text-sm text-stone-400 mt-1.5">
              Від створення до публікації
            </span>
          </div>
        </section>

        <section className="space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#dfc296]/10 border border-[#dfc296]/25 text-xs font-semibold text-[#dfc296]">
              <Cpu className="w-3.5 h-3.5" />
              <span>Принцип роботи</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f7f4ee] tracking-tight">
              Запуск віртуального менеджера у три кроки
            </h2>
            <p className="text-stone-400 text-base">
              Жодного написання коду чи тренування нейромереж — уся логіка будується
              навколо структурованого опису вашого бізнесу.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card rounded-3xl p-7 space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[#dfc296]/15 text-[#dfc296] border border-[#dfc296]/25">
                  КРОК 01
                </span>
                <FileJson className="w-5 h-5 text-stone-500" />
              </div>
              <h3 className="text-xl font-bold text-[#f7f4ee]">
                Заповніть базу знань
              </h3>
              <p className="text-sm text-stone-400 leading-relaxed">
                Вкажіть назву компанії, графік роботи, прайс-лист послуг, часті
                запитання клієнтів та індивідуальні правила спілкування.
              </p>
            </div>

            <div className="glass-card rounded-3xl p-7 space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[#7fa885]/15 text-[#98b89c] border border-[#7fa885]/25">
                  КРОК 02
                </span>
                <Terminal className="w-5 h-5 text-stone-500" />
              </div>
              <h3 className="text-xl font-bold text-[#f7f4ee]">
                Автоматична збірка JSON
              </h3>
              <p className="text-sm text-stone-400 leading-relaxed">
                Система в реальному часі серіалізує дані в компактний JSON-пакет та
                інтегрує його в системний промпт моделі Gemini.
              </p>
            </div>

            <div className="glass-card rounded-3xl p-7 space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white/10 text-[#f3efe6] border border-white/15">
                  КРОК 03
                </span>
                <Globe className="w-5 h-5 text-stone-500" />
              </div>
              <h3 className="text-xl font-bold text-[#f7f4ee]">
                Опублікуйте для клієнтів
              </h3>
              <p className="text-sm text-stone-400 leading-relaxed">
                Отримайте пряме посилання на клієнтський чат одним кліком. Покупці
                бачать лише інтерфейс консультанта без доступу до налаштувань.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7fa885]/12 border border-[#7fa885]/25 text-xs font-semibold text-[#98b89c]">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Живий приклад роботи</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f7f4ee] tracking-tight">
                Як JSON перетворюється на точну відповідь
              </h2>
            </div>

            <div className="inline-flex p-1.5 rounded-2xl bg-[#12110f] border border-white/10 self-start">
              {(Object.keys(NICHE_DEMOS) as NicheKey[]).map((key) => {
                const isSelected = activeNiche === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveNiche(key)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#ebd4b0] to-[#c7a36e] text-[#12110f] shadow-md shadow-[#dfc296]/15'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    {NICHE_DEMOS[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 glass-card rounded-3xl overflow-hidden flex flex-col border-[#dfc296]/20">
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
                  <FileJson className="w-4 h-4 text-[#dfc296]" />
                  <span>knowledge_base.json</span>
                </div>
                <span className="text-[11px] font-mono text-stone-500">
                  {currentDemo.company}
                </span>
              </div>
              <pre className="p-5 text-xs font-mono text-[#a3c4a8] bg-[#0e0d0c]/85 flex-1 overflow-x-auto leading-relaxed">
                {currentDemo.jsonSnippet}
              </pre>
            </div>

            <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#181714] border border-[#dfc296]/40 text-[#dfc296] font-extrabold text-sm flex items-center justify-center">
                    {currentDemo.persona.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#f7f4ee]">
                      {currentDemo.company}
                    </div>
                    <div className="text-xs text-stone-400">
                      Консультант {currentDemo.persona} • Онлайн
                    </div>
                  </div>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#7fa885]/12 text-[#98b89c] border border-[#7fa885]/25">
                  Grounding Active
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-tr-sm px-4 py-3 max-w-[85%] bg-gradient-to-br from-[#3d3427] via-[#2f281e] to-[#241f17] text-[#f7f4ee] text-sm border border-[#dfc296]/30 shadow-lg">
                    {currentDemo.userQuestion}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#181714] border border-[#dfc296]/40 text-[#dfc296] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {currentDemo.persona.charAt(0)}
                  </div>
                  <div className="rounded-2xl rounded-tl-sm px-4 py-3.5 max-w-[85%] bg-white/[0.04] border border-white/10 text-sm text-stone-200 leading-relaxed">
                    <div className="text-[11px] font-semibold text-[#dfc296] mb-1">
                      {currentDemo.persona}
                    </div>
                    {currentDemo.botAnswer}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onStart('chat')}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#dfc296] hover:text-[#f3efe6] transition-colors cursor-pointer"
                >
                  <span>Протестувати власний сценарій у чаті</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="capabilities" className="space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#dfc296]/10 border border-[#dfc296]/25 text-xs font-semibold text-[#dfc296]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Архітектура системи</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f7f4ee] tracking-tight">
              Усе, що потрібно для заміни рутинної підтримки
            </h2>
            <p className="text-stone-400 text-base leading-relaxed">
              Ви описуєте бізнес один раз у візуальному конструкторі — amiGo перетворює
              дані у структурований JSON та веде діалог із клієнтами суворо за регламентом.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 glass-card rounded-3xl p-8 flex flex-col justify-between group hover:border-[#dfc296]/35 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-[#dfc296]/12 border border-[#dfc296]/25 flex items-center justify-center text-[#dfc296] mb-6">
                <FileJson className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#f7f4ee] mb-2.5">
                  Жива серіалізація бази знань у JSON
                </h3>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Додавайте послуги, терміни виконання, відповіді на часті запитання та
                  жорсткі правила поведінки. Кожна зміна миттєво формує валідний JSON-документ,
                  який передається в системний контекст моделі при кожному запиті.
                </p>
              </div>
            </div>

            <div className="md:col-span-5 glass-card rounded-3xl p-8 flex flex-col justify-between group hover:border-[#7fa885]/35 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-[#7fa885]/12 border border-[#7fa885]/25 flex items-center justify-center text-[#98b89c] mb-6">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#f7f4ee] mb-2.5">
                  Захист API та Local-First
                </h3>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Комерційні дані не зберігаються у сторонніх базах. Серверний проксі-шар
                  ізолює ключі доступу від клієнтського браузера.
                </p>
              </div>
            </div>

            <div className="md:col-span-5 glass-card rounded-3xl p-8 flex flex-col justify-between group hover:border-white/25 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-[#f3efe6] mb-6">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#f7f4ee] mb-2.5">
                  Мульти-бот середовище
                </h3>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Створюйте окремих ШІ-менеджерів під різні проєкти, налаштовуйте
                  персону, стиль спілкування та експортуйте конфігурації у файли.
                </p>
              </div>
            </div>

            <div className="md:col-span-7 glass-card rounded-3xl p-8 flex flex-col justify-between group hover:border-[#dfc296]/35 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-[#dfc296]/12 border border-[#dfc296]/25 flex items-center justify-center text-[#dfc296] mb-6">
                <Globe className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#f7f4ee] mb-2.5">
                  Миттєва публікація для клієнтів
                </h3>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Натисніть «Опублікувати» в студії, щоб отримати готове клієнтське
                  посилання. Покупець бачить лише брендований чат із вашим консультантом —
                  без доступу до налаштувань та внутрішніх правил.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#dfc296]/10 border border-[#dfc296]/25 text-xs font-semibold text-[#dfc296]">
              <Zap className="w-3.5 h-3.5" />
              <span>Тарифні плани</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f7f4ee] tracking-tight">
              Прозорі умови для старту та масштабування
            </h2>
            <p className="text-stone-400 text-base">
              Почніть тестування безкоштовно на базовій моделі або підключіть власний
              ключ для високих навантажень.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <div className="glass-card rounded-3xl p-7 flex flex-col justify-between">
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-[#f7f4ee]">Стартовий</h3>
                  <p className="text-xs text-stone-400 mt-1">
                    Для швидкого запуску та демонстрації
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#f7f4ee]">$0</span>
                  <span className="text-sm text-stone-400">/ назавжди</span>
                </div>
                <ul className="space-y-3 text-sm text-stone-300 pt-2 border-t border-white/10">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#7fa885] shrink-0" />
                    <span>Модель Gemini 2.5 Flash</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#7fa885] shrink-0" />
                    <span>Необмежено ботів у браузері</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#7fa885] shrink-0" />
                    <span>Публікація клієнтського чату</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onStart('chat')}
                className="mt-8 w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#f7f4ee] font-semibold text-sm border border-white/10 transition-colors cursor-pointer"
              >
                Почати безкоштовно
              </button>
            </div>

            <div className="relative glass-card rounded-3xl p-7 flex flex-col justify-between border-[#dfc296]/40 shadow-[0_0_50px_-15px_rgba(216,185,138,0.22)]">
              <div className="absolute -top-3.5 right-6 px-3 py-1 rounded-full bg-gradient-to-r from-[#ebd4b0] to-[#c7a36e] text-[11px] font-extrabold uppercase tracking-wider text-[#12110f] shadow-md">
                Рекомендовано
              </div>

              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-[#f7f4ee]">Бізнес BYOK</h3>
                  <p className="text-xs text-[#dfc296]/85 mt-1">
                    Робота через ваш персональний API Key
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#f7f4ee]">$0</span>
                  <span className="text-sm text-stone-400">+ ліміти Google AI</span>
                </div>
                <ul className="space-y-3 text-sm text-stone-200 pt-2 border-t border-white/10">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#dfc296] shrink-0" />
                    <span>Доступ до Gemini 2.5 Pro</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#dfc296] shrink-0" />
                    <span>Пріоритетна швидкість відповідей</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#dfc296] shrink-0" />
                    <span>Експорт та імпорт JSON-бази</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#dfc296] shrink-0" />
                    <span>Кастомна персона та тон менеджера</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onStart('builder')}
                className="mt-8 w-full py-3 rounded-xl bg-gradient-to-r from-[#ebd4b0] to-[#c7a36e] hover:brightness-105 text-[#12110f] font-bold text-sm shadow-lg shadow-[#dfc296]/15 transition-all cursor-pointer"
              >
                Налаштувати в студії
              </button>
            </div>

            <div className="glass-card rounded-3xl p-7 flex flex-col justify-between">
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-[#f7f4ee]">Інтеграція</h3>
                  <p className="text-xs text-stone-400 mt-1">
                    Для власних сайтів та веб-студій
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#f7f4ee]">API</span>
                  <span className="text-sm text-stone-400">/ Edge Ready</span>
                </div>
                <ul className="space-y-3 text-sm text-stone-300 pt-2 border-t border-white/10">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#7fa885] shrink-0" />
                    <span>Безсерверні Cloudflare Functions</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#7fa885] shrink-0" />
                    <span>Пряме посилання для клієнтів</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#7fa885] shrink-0" />
                    <span>Zero-Database архітектура</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onStart('chat')}
                className="mt-8 w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#f7f4ee] font-semibold text-sm border border-white/10 transition-colors cursor-pointer"
              >
                Відкрити демо-чат
              </button>
            </div>
          </div>
        </section>

        <section className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#f7f4ee] tracking-tight">
              Поширені запитання
            </h2>
            <p className="text-sm text-stone-400">
              Відповіді на технічні та бізнес-питання щодо роботи платформи
            </p>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className="glass-card rounded-2xl overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-6 py-4.5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#f7f4ee]">
                      {item.question}
                    </span>
                    <span className="p-1.5 rounded-lg bg-white/5 text-[#dfc296] shrink-0">
                      {isOpen ? (
                        <Minus className="w-4 h-4" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-stone-400 leading-relaxed border-t border-white/5 pt-3.5">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="glass-card rounded-3xl p-8 sm:p-12 border-[#dfc296]/25 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-[#dfc296]/12 blur-3xl" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-6">
              <BrandLogo size="lg" className="shrink-0" />
              <div className="space-y-2 max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#f7f4ee] tracking-tight">
                  Готові створити свого ШІ-консультанта?
                </h2>
                <p className="text-sm sm:text-base text-stone-400 leading-relaxed">
                  Відкрийте конструктор, сформуйте JSON-базу вашої компанії та
                  поділіться готовим клієнтським порталом за хвилину.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onStart('builder')}
                className="px-6 py-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#f7f4ee] font-semibold text-sm border border-white/10 transition-colors cursor-pointer"
              >
                Відкрити конструктор
              </button>
              <button
                type="button"
                onClick={() => onStart('chat')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#ebd4b0] to-[#c7a36e] hover:brightness-105 text-[#12110f] font-extrabold text-sm shadow-lg shadow-[#dfc296]/15 transition-all cursor-pointer"
              >
                <Rocket className="w-4 h-4" />
                <span>Запустити чат</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <footer className="relative z-10 border-t border-white/10 py-8 px-6 text-center text-xs text-stone-500">
        amiGo AI • Інтелектуальна платформа клієнтської підтримки
      </footer>
    </div>
  );
}