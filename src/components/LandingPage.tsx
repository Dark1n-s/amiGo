import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Code2,
  Database,
  Globe2,
  Headset,
  KeyRound,
  MousePointer2,
  Send,
  ShieldCheck,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface LandingPageProps {
  onStart: (initialTab: 'chat' | 'builder') => void;
}

type PresetKey = 'studio' | 'clinic' | 'auto';

const DRUM_PHRASES = [
  'відповідає за 1 секунду',
  'збирає контакти 24/7',
  'передає ліди в Telegram',
  'знає весь ваш прайс',
];

const PRESETS: Record<
  PresetKey,
  {
    label: string;
    company: string;
    persona: string;
    prompts: string[];
    replies: string[];
  }
> = {
  studio: {
    label: 'Веб-студія',
    company: 'Finita Studio',
    persona: 'Марія',
    prompts: [
      'Які послуги та ціни?',
      'З’єднайте з живим менеджером',
      'Мій телефон +380991234567',
    ],
    replies: [
      'Створюємо лендінги від 450$ та корпоративні сайти від 900$. Напишіть, який формат вам потрібен — зорієнтую за термінами.',
      'Звісно. Передаю діалог менеджеру команди — він скоро долучиться.',
      'Дякую! Передала ваш номер менеджеру, щоб він міг зв’язатися з вами.',
    ],
  },
  clinic: {
    label: 'Стоматологія',
    company: 'Dentis Pro',
    persona: 'Олена',
    prompts: [
      'Які послуги та ціни?',
      'З’єднайте з живим менеджером',
      'Мій телефон +380991234567',
    ],
    replies: [
      'Проводимо професійну гігієну AirFlow за 1 800 грн. Прийом триває близько 45 хвилин. Підібрати зручний час?',
      'Звісно. Передаю діалог адміністратору клініки — він скоро долучиться.',
      'Дякую! Передала ваш номер адміністратору, щоб він міг зв’язатися з вами.',
    ],
  },
  auto: {
    label: 'Автосервіс',
    company: 'Northline Garage',
    persona: 'Андрій',
    prompts: [
      'Які послуги та ціни?',
      'З’єднайте з живим менеджером',
      'Мій телефон +380991234567',
    ],
    replies: [
      'Виконуємо діагностику, технічне обслуговування та ремонт ходової. Вартість залежить від моделі авто — підкажіть марку й рік випуску.',
      'Звісно. Передаю діалог майстру-приймальнику — він скоро долучиться.',
      'Дякую! Передала ваш номер майстру-приймальнику для зв’язку.',
    ],
  },
};

interface DemoMessage {
  role: 'visitor' | 'assistant';
  text: string;
}

const FAQ_ITEMS = [
  {
    question: 'Чи потрібні навички програмування для запуску?',
    answer:
      'Ні. Додайте послуги вручну або імпортуйте прайс звичайним текстом. Для сайту скопіюйте один рядок script-коду з amiGo та вставте його перед закривальним тегом body.',
  },
  {
    question: 'Де зберігаються дані та AI-ключі?',
    answer:
      'Конфігурації ботів зберігаються у Cloudflare D1, опубліковані профілі кешуються у Workers KV. Ключі AI-провайдерів використовуються на серверному боці та не передаються відвідувачам.',
  },
  {
    question: 'Чи можна налаштувати віджет під бренд компанії?',
    answer:
      'Так. У конструкторі доступні акцентний колір, позиція віджета, текст запуску та логотип компанії. Зміни одразу відображаються у live preview.',
  },
  {
    question: 'Що відбувається, коли клієнту потрібен менеджер?',
    answer:
      'Клієнт може попросити людину або залишити контакт. Діалог переходить у live inbox, а менеджер отримує сповіщення в Telegram і може відповісти клієнту.',
  },
  {
    question: 'Що буде, якщо основний AI-провайдер недоступний?',
    answer:
      'Запити спершу обробляє Groq. Якщо його ключі вичерпано або сервіс тимчасово недоступний, маршрутизатор автоматично переходить до пулу ключів Gemini.',
  },
];

const ARCHITECTURE = [
  {
    icon: Database,
    title: 'Cloudflare D1 + Workers KV',
    detail:
      'Надійне сховище конфігурацій і швидкий edge-кеш опублікованих профілів.',
    tag: 'CLOUD DATA',
  },
  {
    icon: Zap,
    title: 'Groq Primary + Gemini Pool',
    detail:
      'Основний швидкий inference з автоматичним failover на пул ключів Gemini.',
    tag: 'AI ROUTING',
  },
  {
    icon: KeyRound,
    title: 'Google OAuth та сесії',
    detail:
      'Зручний вхід у студію та захищений доступ до ботів і діалогів команди.',
    tag: 'AUTH',
  },
  {
    icon: Globe2,
    title: 'Кастомний бренд-віджет',
    detail:
      'Легке вбудовування на сайт з вашим кольором, позицією, текстом і логотипом.',
    tag: 'EMBED',
  },
];

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    if (!('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsVisible(true);
        observer.unobserve(element);
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={`reveal-on-scroll ${isVisible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export function LandingPage({ onStart }: LandingPageProps) {
  const [drumIndex, setDrumIndex] = useState(0);
  const [drumTransition, setDrumTransition] = useState(true);
  const [preset, setPreset] = useState<PresetKey>('studio');
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [contact, setContact] = useState('');
  const [contactSaved, setContactSaved] = useState(false);
  const [isEscalated, setIsEscalated] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const demo = PRESETS[preset];

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setDrumIndex((current) => (current >= DRUM_PHRASES.length ? 1 : current + 1));
    }, 2800);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const container = chatContainerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages, isEscalated, preset, contactSaved]);

  const choosePreset = (nextPreset: PresetKey) => {
    setPreset(nextPreset);
    setMessages([]);
    setContact('');
    setContactSaved(false);
    setIsEscalated(false);
  };

  const runScenario = (index: number) => {
    const visitorText = demo.prompts[index];
    setMessages([
      { role: 'visitor', text: visitorText },
      { role: 'assistant', text: demo.replies[index] },
    ]);
    setIsEscalated(index > 0);
    setContact(index === 2 ? '+380991234567' : '');
    setContactSaved(index === 2);
  };

  const saveContact = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contact.trim()) return;
    setContactSaved(true);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7F7F5] text-[#141413]">
      <header className="sticky top-0 z-30 h-16 border-b border-[#DCDCD6] bg-white/90 backdrop-blur-md md:h-[72px]">
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between px-4 md:px-6 lg:px-10">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-2 whitespace-nowrap text-xl font-bold tracking-tight text-[#141413]"
          >
            <BrandLogo size="sm" decorative />
            <span className="font-display text-xl font-bold">amiGo</span>
          </a>
          <nav className="hidden items-center gap-8 text-[15px] font-semibold text-[#52524E] md:flex">
            <a className="transition-colors hover:text-[#141413]" href="#capabilities">
              Можливості
            </a>
            <a className="transition-colors hover:text-[#141413]" href="#workflow">
              Як це працює
            </a>
            <a className="transition-colors hover:text-[#141413]" href="#architecture">
              Архітектура
            </a>
            <a className="transition-colors hover:text-[#141413]" href="#faq">
              FAQ
            </a>
          </nav>
          <button
            type="button"
            onClick={() => onStart('builder')}
            className="studio-primary-button min-h-11 shrink-0 rounded-lg px-3 py-2 text-xs font-semibold sm:px-5 sm:py-2.5 sm:text-[15px]"
          >
            <span className="sm:hidden">Студія</span>
            <span className="hidden sm:inline">Відкрити студію</span>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="relative isolate mx-auto grid max-w-[1360px] items-center gap-9 px-4 pb-14 pt-10 sm:gap-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:px-10 lg:pb-28 lg:pt-24">
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
            <span className="hero-ambient-orb absolute -left-40 -top-20 h-[36rem] w-[36rem] rounded-full" />
            <span className="hero-ambient-orb hero-ambient-orb-delayed absolute -right-36 top-10 h-[32rem] w-[32rem] rounded-full" />
            <span className="hero-dot-grid absolute inset-0" />
          </div>
          <div className="relative z-10 min-w-0 w-full max-w-2xl animate-fade-up">
            <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-[#D8E3F8] bg-[#EEF4FF] px-4 py-1.5 text-xs font-bold tracking-[0.12em] text-[#2857A7] sm:text-sm">
              <span className="animate-live-pulse h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
              AI-КОНСУЛЬТАНТ ДЛЯ БІЗНЕСУ · GROQ + GEMINI
            </div>
            <h1 className="max-w-[760px] text-[28px] font-extrabold leading-[1.15] tracking-[-0.055em] text-[#141413] sm:text-5xl lg:text-[54px]">
              Клієнтський сервіс, який
            </h1>
            <div
              className="mt-2 h-[40px] w-full max-w-full min-w-0 overflow-x-hidden overflow-y-hidden leading-[40px] sm:mt-3 sm:h-[52px] sm:leading-[52px] lg:h-[60px] lg:leading-[60px]"
              role="status"
              aria-live="polite"
              aria-label={DRUM_PHRASES[drumIndex % DRUM_PHRASES.length]}
            >
              <div
                onTransitionEnd={() => {
                  if (drumIndex === DRUM_PHRASES.length) {
                    setDrumTransition(false);
                    setDrumIndex(0);
                    window.requestAnimationFrame(() => {
                      window.requestAnimationFrame(() => setDrumTransition(true));
                    });
                  }
                }}
                style={{
                  transform: `translateY(-${drumIndex * 100}%)`,
                }}
                className={`hero-drum-track relative h-full ${
                  drumTransition ? '' : 'is-resetting'
                }`}
              >
                {[...DRUM_PHRASES, DRUM_PHRASES[0]].map((phrase, index) => (
                  <div
                    key={`${phrase}-${index}`}
                    style={{ top: `${index * 100}%` }}
                    className="absolute inset-x-0 flex h-full items-center whitespace-nowrap font-sans text-[clamp(1.35rem,2.7vw,2.75rem)] font-extrabold leading-[40px] tracking-tight text-[#2563EB] sm:leading-[52px] lg:leading-[60px]"
                    aria-hidden={index !== drumIndex % (DRUM_PHRASES.length + 1)}
                  >
                    {phrase}
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#52524E] sm:mt-6 sm:text-lg lg:text-[19px]">
              Створіть AI-консультанта на основі ваших послуг і прайсу. Він
              відповідатиме клієнтам, збиратиме контакти та передаватиме важливі
              розмови команді.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onStart('builder')}
                className="studio-primary-button inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-xl px-5 py-3 text-sm font-semibold shadow-[0_8px_24px_-12px_rgba(24,24,27,0.55)] sm:px-7 sm:py-4 sm:text-base"
              >
                Створити бота безкоштовно
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#architecture"
                className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap px-2 py-3 text-sm font-semibold text-[#52524E] transition-colors hover:text-[#141413] sm:px-3 sm:py-4 sm:text-base"
              >
                Подивитись архітектуру
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-6 flex items-start gap-2.5 text-xs leading-relaxed text-[#52524E] sm:mt-8 sm:text-sm">
              <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
              AI-ключі залишаються на сервері · налаштування у хмарі
            </div>
          </div>

          <div className="relative z-10 mx-auto min-w-0 w-full max-w-full animate-fade-up animate-fade-up-delay-1 lg:max-w-[640px]">
            <div className="flex h-[640px] w-full max-w-full flex-col overflow-hidden rounded-[28px] border border-[#E4E4E0] bg-white shadow-[0_24px_70px_-38px_rgba(24,24,27,0.28)]">
              <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[#E4E4E0] px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <BrandLogo size="sm" decorative />
                  <div className="min-w-0">
                    <div className="truncate text-base font-semibold text-[#141413]">
                      {demo.company}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-sm text-[#777772]">
                      <span className="animate-live-pulse h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {demo.persona} · онлайн
                    </div>
                  </div>
                </div>
                <span className="ml-2 shrink-0 rounded-full bg-[#F0EFEA] px-3 py-1.5 font-mono text-[11px] text-[#5C5C58]">
                  LIVE DEMO
                </span>
              </div>

              <div className="flex h-[64px] shrink-0 items-center border-b border-[#E4E4E0] px-5">
                <div className="daylight-scrollbar flex flex-nowrap gap-2 overflow-x-auto">
                  {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => choosePreset(key)}
                      aria-pressed={preset === key}
                      className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                        preset === key
                          ? 'border-[#18181B] bg-[#18181B] text-white'
                          : 'border-[#E4E4E0] bg-white text-[#5C5C58] hover:bg-[#F7F7F5]'
                      }`}
                    >
                      {PRESETS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={chatContainerRef}
                className="daylight-scrollbar h-[290px] shrink-0 space-y-4 overflow-y-auto bg-[#FBFBF9] p-5 sm:p-6"
              >
                {messages.length === 0 ? (
                  <div className="flex h-full items-start gap-2.5">
                    <BrandLogo size="sm" decorative />
                    <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-[#E4E4E0] bg-white p-4 text-[15px] leading-6 text-[#5C5C58] shadow-sm">
                      Вітаю! Я {demo.persona}, AI-консультант {demo.company}. Що
                      підказати?
                    </div>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <div
                      key={`${preset}-${index}-${message.text}`}
                      className={`flex animate-message-in items-start gap-2.5 ${
                        message.role === 'visitor' ? 'justify-end' : ''
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <BrandLogo size="sm" decorative />
                      )}
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-6 ${
                          message.role === 'visitor'
                            ? 'user-bubble-animated-border text-[#F8FAFC]'
                            : 'rounded-tl-sm border border-[#E4E4E0] bg-white text-[#141413] shadow-sm'
                        }`}
                      >
                        {message.text}
                      </div>
                    </div>
                  ))
                )}
                {isEscalated && (
                  <div className="ml-12 animate-message-in rounded-xl border border-[#C7D8FB] bg-[#EEF4FF] p-4 text-sm leading-6 text-[#2857A7]">
                    <div className="flex items-center gap-2 font-semibold">
                      <Send className="h-5 w-5" />
                      Менеджера сповіщено в Telegram
                    </div>
                    {contactSaved ? (
                      <p className="mt-1 text-[#5C5C58]">
                        Контакт передано команді: {contact}
                      </p>
                    ) : (
                      <form onSubmit={saveContact} className="mt-2 flex gap-2">
                        <input
                          aria-label="Ваш контакт"
                          value={contact}
                          onChange={(event) => setContact(event.target.value)}
                          placeholder="Телефон, email або Telegram"
                          className="min-w-0 flex-1 rounded-lg border border-[#D8E3F8] bg-white px-3 py-2.5 text-xs text-[#141413] outline-none focus:border-[#2563EB]"
                        />
                        <button
                          type="submit"
                          className="shrink-0 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                        >
                          Надіслати
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              <div className="min-h-0 flex-1 border-t border-[#E4E4E0] px-5 py-4">
              <div className="mb-4 flex items-center gap-2.5 text-sm font-semibold uppercase tracking-wide text-[#777772]">
                <MousePointer2 className="h-4 w-4 text-[#2563EB]" />
                  Спробуйте сценарій
                </div>
                <div className="daylight-scrollbar flex flex-nowrap gap-2 overflow-x-auto sm:flex-wrap">
                  {demo.prompts.map((prompt, index) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => runScenario(index)}
                      className="min-h-11 shrink-0 whitespace-nowrap rounded-full border border-[#E4E4E0] bg-white px-4 py-2 text-left text-xs font-medium text-[#5C5C58] transition-colors hover:border-[#B9CCF6] hover:bg-[#F5F8FF] hover:text-[#2563EB] sm:text-sm"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs text-[#8A8A84]">
                  <Sparkles className="h-4 w-4 text-[#2563EB]" />
                  Кожен сценарій оновлює діалог без прокручування сторінки
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Показники amiGo" className="border-y border-[#E4E4E0] bg-white">
          <div className="mx-auto grid max-w-[1360px] grid-cols-2 divide-x divide-y divide-[#E4E4E0] px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-10 lg:divide-y-0">
            {[
              ['< 1.2 сек', 'швидкість відповіді', Timer],
              ['24/7', 'без вихідних', Globe2],
              ['1 рядок', 'інтеграції <script>', Code2],
              ['99.9%', 'відмовостійкість Groq + Gemini', Zap],
            ].map(([metric, label, Icon], index) => {
              const MetricIcon = Icon;
              return (
                <Reveal
                  key={metric as string}
                  delay={index * 90}
                  className="flex min-h-40 flex-col justify-center px-5 py-8 sm:px-8"
                >
                  <div className="flex items-center gap-2">
                    <MetricIcon className="h-6 w-6 text-[#2563EB]" />
                    <span className="font-display text-3xl font-semibold tracking-[-0.06em] text-[#141413] lg:text-4xl">
                      {metric as string}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#777772] lg:text-base">
                    {label as string}
                  </p>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="workflow" className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-28">
          <Reveal className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2563EB] sm:text-sm">
                Запуск без розробки
              </p>
              <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.06em] text-[#141413] sm:text-4xl lg:text-[42px]">
                Від прайсу до першої розмови — три кроки
              </h2>
            </div>
            <p className="max-w-lg text-base leading-relaxed text-[#5C5C58] lg:text-lg">
              amiGo збирає знання, бренд і канали зв’язку у простий робочий процес.
            </p>
          </Reveal>
          <div className="grid gap-4 lg:grid-cols-3">
            <Reveal delay={0}>
              <article className="relative card-lift rounded-2xl border border-[#E4E4E0] bg-white p-7 lg:p-9">
                <span aria-hidden="true" className="workflow-connector hidden lg:block" />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#2563EB]">01 / IMPORT</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#2857A7]">
                    <Database className="h-6 w-6" />
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold text-[#141413] lg:text-[22px]">Імпортуйте базу знань</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#5C5C58] lg:text-base">
                  Вставте прайс або опис компанії — AI структурує послуги, ціни та відповіді.
                </p>
                <div className="mt-6 rounded-xl border border-[#E4E4E0] bg-[#FBFBF9] p-4">
                  <div className="mb-3 flex items-center gap-2.5 text-xs font-semibold text-[#5C5C58]">
                    <Sparkles className="h-5 w-5 text-[#2563EB]" />
                    AI KNOWLEDGE IMPORT
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-4/5 rounded-full bg-[#E4E4E0]" />
                    <div className="h-2 w-3/5 rounded-full bg-[#E4E4E0]" />
                    <div className="mt-3 flex items-center gap-2.5 rounded-lg bg-white p-3 text-xs text-[#5C5C58]">
                      <Check className="h-4 w-4 text-emerald-600" />
                      12 послуг структуровано
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
            <Reveal delay={110}>
              <article className="relative card-lift rounded-2xl border border-[#E4E4E0] bg-white p-7 lg:p-9">
                <span
                  aria-hidden="true"
                  className="workflow-connector workflow-connector-delayed hidden lg:block"
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#2563EB]">02 / BRAND</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#2857A7]">
                    <Sparkles className="h-6 w-6" />
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold text-[#141413] lg:text-[22px]">Налаштуйте віджет</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#5C5C58] lg:text-base">
                  Підберіть колір, розташування, текст запуску та логотип у live preview.
                </p>
                <div className="mt-6 rounded-xl border border-[#E4E4E0] bg-[#F0EFEA] p-4">
                  <div className="flex items-center justify-between rounded-lg bg-white p-3.5 shadow-sm">
                    <div className="flex items-center gap-2">
                      <BrandLogo size="sm" decorative />
                      <div>
                        <div className="text-xs font-semibold text-[#141413]">Ваш бренд</div>
                        <div className="text-[11px] text-[#8A8A84]">Онлайн-консультант</div>
                      </div>
                    </div>
                    <span className="h-6 w-6 rounded-full bg-[#2563EB]" />
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <span className="h-2 flex-1 rounded-full bg-[#2563EB]" />
                    <span className="h-2 flex-1 rounded-full bg-[#E4E4E0]" />
                    <span className="h-2 flex-1 rounded-full bg-[#E4E4E0]" />
                  </div>
                </div>
              </article>
            </Reveal>
            <Reveal delay={220}>
              <article className="relative card-lift rounded-2xl border border-[#E4E4E0] bg-white p-7 lg:p-9">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#2563EB]">03 / EMBED</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#2857A7]">
                    <Code2 className="h-6 w-6" />
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold text-[#141413] lg:text-[22px]">Встановіть одним рядком</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#5C5C58] lg:text-base">
                  Опублікуйте віджет і додайте короткий script на сторінку сайту.
                </p>
                <div className="mt-6 rounded-xl border border-[#29292D] bg-[#18181B] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <code className="block break-all text-[11px] leading-6 text-[#C7D2FE]">
                    &lt;script src=&quot;.../widget.js&quot; data-amigo-bot=&quot;...&quot;&gt;
                  </code>
                </div>
              </article>
            </Reveal>
          </div>
        </section>

        <section className="border-y border-[#E4E4E0] bg-white">
          <div className="mx-auto grid max-w-[1360px] gap-12 px-6 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-10 lg:py-28">
            <Reveal className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2563EB] sm:text-sm">
                Людина завжди поруч
              </p>
              <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.06em] text-[#141413] sm:text-4xl lg:text-[42px]">
                AI розпізнає момент, коли потрібна команда
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#5C5C58] lg:text-lg">
                Коли клієнт просить менеджера або потрібна персональна консультація,
                amiGo збирає контакт, передає контекст у live inbox і надсилає
                сповіщення в Telegram.
              </p>
              <ul className="mt-8 space-y-4 text-base text-[#5C5C58]">
                {[
                  'Передача діалогу з історією повідомлень',
                  'Контакт відвідувача прямо у віджеті',
                  'Відповідь менеджера з єдиного inbox',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF4FF]">
                      <Check className="h-4 w-4 text-[#2857A7]" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal className="grid gap-4 sm:grid-cols-[1fr_0.8fr]" delay={100}>
              <div className="rounded-2xl border border-[#E4E4E0] bg-[#FBFBF9] p-6 lg:p-8">
                <div className="mb-5 flex items-center gap-3 border-b border-[#E4E4E0] pb-4">
                  <Headset className="h-6 w-6 text-[#2563EB]" />
                  <span className="text-base font-semibold text-[#141413]">Діалог клієнта</span>
                  <span className="ml-auto rounded-full bg-[#FFF2E5] px-3 py-1.5 text-[11px] font-semibold text-[#B45309]">ЕСКАЛАЦІЯ</span>
                </div>
                <div className="space-y-3">
                  <div className="user-bubble-animated-border ml-auto max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed text-[#F8FAFC]">
                    Можна поговорити з живою людиною?
                  </div>
                  <div className="flex items-start gap-2">
                    <BrandLogo size="sm" decorative />
                    <div className="max-w-[90%] rounded-xl border border-[#E4E4E0] bg-white px-4 py-3 text-[13px] leading-relaxed text-[#5C5C58]">
                      Так, передаю розмову менеджеру. Залиште номер — він зателефонує.
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#D8E3F8] bg-[#EEF4FF] p-4">
                    <label className="block text-xs font-semibold text-[#2857A7]">
                      Контакт для зв’язку
                    </label>
                    <div className="mt-3 flex items-center justify-between rounded-lg border border-[#D8E3F8] bg-white px-3 py-2.5 text-xs text-[#777772]">
                      +380 99 123 45 67
                      <Check className="h-3 w-3 text-emerald-600" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col justify-center gap-4">
                <div className="rounded-2xl border border-[#C7D8FB] bg-[#EEF4FF] p-6 shadow-[0_12px_30px_-24px_rgba(37,99,235,0.5)]">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                      <Bell className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#141413]">Нове звернення</p>
                      <p className="text-xs text-[#777772]">Telegram · щойно</p>
                    </div>
                  </div>
                  <p className="mt-4 text-[13px] leading-relaxed text-[#5C5C58]">
                    Клієнт просить консультацію. Контакт і контекст у live inbox.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
                    Відкрити діалог <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
                <div className="rounded-xl border border-[#E4E4E0] bg-white px-5 py-4 text-xs text-[#5C5C58]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="animate-live-pulse h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Менеджер може продовжити розмову
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="architecture" className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-28">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2563EB] sm:text-sm">
              Продумано для реального бізнесу
            </p>
            <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.06em] text-[#141413] sm:text-4xl lg:text-[42px]">
              Проста студія. Надійна архітектура.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#5C5C58] lg:text-lg">
              Кожна частина amiGo працює разом — від авторизації до відповіді клієнту.
            </p>
          </div>
          <div id="capabilities" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ARCHITECTURE.map(({ icon: Icon, title, detail, tag }, index) => (
              <Reveal
                key={title}
                delay={index * 100}
              >
                <article className="card-lift rounded-2xl border border-[#E4E4E0] bg-white p-7 lg:p-9">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#2857A7]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-mono text-[11px] font-semibold tracking-wide text-[#8A8A84]">
                      {tag}
                    </span>
                  </div>
                  <h3 className="mt-7 text-xl font-semibold tracking-[-0.02em] text-[#141413] lg:text-[22px]">
                    {title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#5C5C58] lg:text-base">{detail}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="faq" className="border-y border-[#E4E4E0] bg-white">
          <div className="mx-auto grid max-w-[1360px] gap-12 px-6 py-20 lg:grid-cols-[0.7fr_1.3fr] lg:px-10 lg:py-28">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2563EB] sm:text-sm">
                FAQ
              </p>
              <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.06em] text-[#141413] sm:text-4xl lg:text-[42px]">
                Маєте питання?
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-[#5C5C58] lg:text-lg">
                Коротко про запуск, безпеку, брендинг і допомогу команди.
              </p>
            </div>
            <div className="divide-y divide-[#E4E4E0] border-y border-[#E4E4E0]">
              {FAQ_ITEMS.map(({ question, answer }, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div key={question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      className="flex min-h-11 w-full items-center justify-between gap-4 py-6 text-left"
                    >
                      <span className="text-[15px] font-semibold text-[#141413] lg:text-base">{question}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#777772] transition-transform ${
                          isOpen ? 'rotate-180 text-[#2563EB]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="max-w-3xl pb-6 pr-10 text-[15px] leading-relaxed text-[#5C5C58] animate-fade-up lg:text-base">
                        {answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-28">
          <Reveal className="relative overflow-hidden rounded-3xl bg-[#18181B] px-8 py-14 text-white sm:px-12 lg:px-16 lg:py-16">
            <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/25 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-9 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#9CB8FF]">
                  amiGo workspace
                </p>
                <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.06em] sm:text-4xl lg:text-[42px]">
                  Відповідайте швидше. Не втрачайте жодного ліда.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-white/70 lg:text-lg">
                  Створіть консультанта та передайте рутину AI, залишивши важливі рішення команді.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStart('builder')}
                className="studio-secondary-button inline-flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-5 py-3 text-sm font-semibold sm:px-7 sm:py-4 sm:text-base"
              >
                Відкрити студію
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-[#E4E4E0] bg-white">
        <div className="mx-auto grid max-w-[1360px] gap-8 px-6 py-10 lg:px-10 md:grid-cols-[1fr_auto_1fr] md:items-center">
          <a
            href="#top"
            className="flex items-center gap-2 text-sm font-semibold text-[#141413]"
          >
            <BrandLogo size="sm" decorative />
            <span className="font-display text-sm font-bold">amiGo</span>
          </a>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#5C5C58]">
            <a className="hover:text-[#2563EB]" href="#capabilities">Можливості</a>
            <a className="hover:text-[#2563EB]" href="#workflow">Запуск</a>
            <a className="hover:text-[#2563EB]" href="#architecture">Архітектура</a>
            <a className="hover:text-[#2563EB]" href="#faq">FAQ</a>
          </nav>
          <div className="flex items-center gap-2.5 text-sm text-[#777772] md:justify-end">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#2857A7]">
              <Check className="h-5 w-5" />
            </span>
            Groq + Gemini · Cloudflare D1 + KV
          </div>
          <p className="text-xs text-[#8A8A84] md:col-span-3 md:border-t md:border-[#E4E4E0] md:pt-6">
            amiGo · Хмарна платформа для клієнтських розмов
          </p>
        </div>
      </footer>
    </div>
  );
}
