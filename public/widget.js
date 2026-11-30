(function () {
  if (window.__AMIGO_WIDGET_LOADED__) return;
  window.__AMIGO_WIDGET_LOADED__ = true;

  var scriptTag =
    document.currentScript ||
    document.querySelector('script[data-amigo-bot]');

  if (!scriptTag) return;

  var rawAttr = (scriptTag.getAttribute('data-amigo-bot') || '').trim();
  if (!rawAttr) return;

  var botId = rawAttr;
  if (rawAttr.indexOf('/c/') !== -1) {
    var parts = rawAttr.split('/c/');
    botId = (parts[1] || '').split(/[?#\/]/)[0] || rawAttr;
  } else if (rawAttr.indexOf('bot=') !== -1) {
    try {
      var parsedAttrUrl = new URL(rawAttr, window.location.origin);
      botId = parsedAttrUrl.searchParams.get('bot') || rawAttr;
    } catch (e) {}
  }

  var scriptUrl = new URL(scriptTag.src);
  var baseOrigin = scriptUrl.origin;
  var iframeSrc =
    baseOrigin + '/c/' + encodeURIComponent(botId) + '?embed=1';

  var style = document.createElement('style');
  style.textContent = [
    '#amigo-widget-btn {',
    '  position: fixed;',
    '  bottom: 22px;',
    '  right: 22px;',
    '  width: 58px;',
    '  height: 58px;',
    '  border-radius: 9999px;',
    '  background: #dfc296;',
    '  color: #12110f;',
    '  border: 1px solid rgba(255, 255, 255, 0.25);',
    '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);',
    '  cursor: pointer;',
    '  z-index: 2147483646;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  transition: transform 0.22s ease, box-shadow 0.22s ease;',
    '  padding: 0;',
    '}',
    '#amigo-widget-btn:hover {',
    '  transform: translateY(-3px) scale(1.04);',
    '  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.55);',
    '}',
    '#amigo-widget-btn img {',
    '  width: 100%;',
    '  height: 100%;',
    '  border-radius: inherit;',
    '  object-fit: cover;',
    '}',
    '#amigo-widget-box {',
    '  position: fixed;',
    '  bottom: 92px;',
    '  right: 22px;',
    '  width: 380px;',
    '  max-width: calc(100vw - 32px);',
    '  height: 560px;',
    '  max-height: calc(100vh - 116px);',
    '  border-radius: 22px;',
    '  overflow: hidden;',
    '  background: #090908;',
    '  border: 1px solid rgba(223, 194, 150, 0.28);',
    '  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);',
    '  z-index: 2147483647;',
    '  opacity: 0;',
    '  pointer-events: none;',
    '  transform: translateY(14px) scale(0.97);',
    '  transition: opacity 0.22s ease, transform 0.22s ease;',
    '}',
    '#amigo-widget-box.amigo-open {',
    '  opacity: 1;',
    '  pointer-events: auto;',
    '  transform: translateY(0) scale(1);',
    '}',
    '#amigo-widget-box iframe {',
    '  width: 100%;',
    '  height: 100%;',
    '  border: none;',
    '  display: block;',
    '}',
    '#amigo-widget-greeting {',
    '  position: fixed;',
    '  bottom: 34px;',
    '  right: 92px;',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 8px;',
    '  max-width: min(320px, calc(100vw - 112px));',
    '  padding: 10px 12px 10px 14px;',
    '  border: 1px solid rgba(223, 194, 150, 0.35);',
    '  border-radius: 16px;',
    '  background: #171512;',
    '  color: #f7f4ee;',
    '  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);',
    '  font: 13px/1.35 system-ui, sans-serif;',
    '  z-index: 2147483645;',
    '}',
    '#amigo-widget-greeting-text {',
    '  overflow-wrap: anywhere;',
    '}',
    '#amigo-widget-greeting-close {',
    '  flex: none;',
    '  width: 22px;',
    '  height: 22px;',
    '  border: 0;',
    '  border-radius: 50%;',
    '  background: rgba(255, 255, 255, 0.1);',
    '  color: inherit;',
    '  cursor: pointer;',
    '  font: 18px/1 system-ui, sans-serif;',
    '}',
    '@media (max-width: 480px) {',
    '  #amigo-widget-box {',
    '    left: 12px;',
    '    right: 12px;',
    '    bottom: 84px;',
    '    width: auto;',
    '    max-width: none;',
    '    height: calc(100vh - 104px);',
    '  }',
    '  #amigo-widget-btn {',
    '    bottom: 16px;',
    '  }',
    '  #amigo-widget-greeting {',
    '    bottom: 24px;',
    '  }',
    '}',
  ].join('\n');
  document.head.appendChild(style);

  var chatIconSvg =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  var closeIconSvg =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  var widgetConfig = {
    accentColor: '#dfc296',
    position: 'bottom-right',
    launcherGreeting: 'Маєте питання? Підкажу за 10 сек',
    logoUrl: '',
  };
  var btn = document.createElement('button');
  btn.id = 'amigo-widget-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Відкрити онлайн-консультанта');

  var box = document.createElement('div');
  box.id = 'amigo-widget-box';

  var greeting = null;
  var greetingDismissed = false;
  var iframeLoaded = false;
  var isOpen = false;

  function getContrastColor(color) {
    var match = /^#([\da-f]{6})$/i.exec(color);
    if (!match) return '#12110f';
    var value = match[1];
    var channels = [0, 2, 4].map(function (offset) {
      var channel = parseInt(value.slice(offset, offset + 2), 16) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    var luminance =
      channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    return luminance > 0.179 ? '#12110f' : '#f7f4ee';
  }

  function renderButtonIcon() {
    btn.style.color = getContrastColor(widgetConfig.accentColor);
    if (isOpen) {
      btn.innerHTML = closeIconSvg;
      btn.setAttribute('aria-label', 'Закрити чат');
      return;
    }

    btn.setAttribute('aria-label', 'Відкрити онлайн-консультанта');
    if (!widgetConfig.logoUrl) {
      btn.innerHTML = chatIconSvg;
      return;
    }

    var logo = document.createElement('img');
    logo.src = widgetConfig.logoUrl;
    logo.alt = '';
    logo.onerror = function () {
      if (!isOpen && btn.contains(logo)) btn.innerHTML = chatIconSvg;
    };
    btn.replaceChildren(logo);
  }

  function hideGreeting(dismissed) {
    if (dismissed) greetingDismissed = true;
    if (greeting) {
      greeting.remove();
      greeting = null;
    }
  }

  function renderGreeting() {
    hideGreeting(false);
    if (!widgetConfig.launcherGreeting || greetingDismissed || isOpen) return;

    greeting = document.createElement('div');
    greeting.id = 'amigo-widget-greeting';
    greeting.style.left =
      widgetConfig.position === 'bottom-left' ? '92px' : 'auto';
    greeting.style.right =
      widgetConfig.position === 'bottom-left' ? 'auto' : '92px';
    var greetingText = document.createElement('span');
    greetingText.id = 'amigo-widget-greeting-text';
    greetingText.textContent = widgetConfig.launcherGreeting;
    var closeGreeting = document.createElement('button');
    closeGreeting.id = 'amigo-widget-greeting-close';
    closeGreeting.type = 'button';
    closeGreeting.setAttribute('aria-label', 'Закрити підказку');
    closeGreeting.textContent = '×';
    closeGreeting.addEventListener('click', function () {
      hideGreeting(true);
    });
    greeting.appendChild(greetingText);
    greeting.appendChild(closeGreeting);
    document.body.appendChild(greeting);
  }

  function applyWidgetConfig(config) {
    var accentColor =
      typeof config.accentColor === 'string' &&
      /^#[\da-f]{6}$/i.test(config.accentColor)
        ? config.accentColor
        : '#dfc296';
    var position =
      config.position === 'bottom-left' ? 'bottom-left' : 'bottom-right';
    widgetConfig = {
      accentColor: accentColor,
      position: position,
      launcherGreeting:
        typeof config.launcherGreeting === 'string'
          ? config.launcherGreeting
          : 'Маєте питання? Підкажу за 10 сек',
      logoUrl:
        typeof config.logoUrl === 'string' &&
        /^https?:\/\//i.test(config.logoUrl)
          ? config.logoUrl
          : '',
    };

    var isLeft = position === 'bottom-left';
    btn.style.backgroundColor = accentColor;
    btn.style.left = isLeft ? '22px' : 'auto';
    btn.style.right = isLeft ? 'auto' : '22px';
    box.style.left = isLeft ? '22px' : 'auto';
    box.style.right = isLeft ? 'auto' : '22px';
    box.style.borderColor = accentColor;
    renderButtonIcon();
    renderGreeting();
  }

  btn.addEventListener('click', function () {
    isOpen = !isOpen;
    if (isOpen) {
      hideGreeting(true);
      if (!iframeLoaded) {
        var iframe = document.createElement('iframe');
        iframe.src = iframeSrc;
        iframe.title = 'amiGo Консультант';
        box.appendChild(iframe);
        iframeLoaded = true;
      }
      box.classList.add('amigo-open');
    } else {
      box.classList.remove('amigo-open');
    }
    renderButtonIcon();
  });

  document.body.appendChild(box);
  document.body.appendChild(btn);
  renderButtonIcon();
  renderGreeting();

  fetch(baseOrigin + '/api/bot?id=' + encodeURIComponent(botId))
    .then(function (response) {
      if (!response.ok) throw new Error('Public bot profile request failed.');
      return response.json();
    })
    .then(function (profile) {
      if (profile && profile.widgetConfig) {
        applyWidgetConfig(profile.widgetConfig);
      }
    })
    .catch(function (error) {
      console.error('Failed to load amiGo widget appearance.', error);
    });
})();