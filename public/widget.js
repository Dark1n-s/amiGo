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
    '  background: linear-gradient(135deg, #ebd4b0 0%, #c7a36e 100%);',
    '  color: #12110f;',
    '  border: 1px solid rgba(255, 255, 255, 0.25);',
    '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(223, 194, 150, 0.3);',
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
    '  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.55), 0 0 16px rgba(223, 194, 150, 0.35);',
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
    '@media (max-width: 480px) {',
    '  #amigo-widget-box {',
    '    right: 12px;',
    '    left: 12px;',
    '    bottom: 84px;',
    '    width: auto;',
    '    max-width: none;',
    '    height: calc(100vh - 104px);',
    '  }',
    '  #amigo-widget-btn {',
    '    right: 16px;',
    '    bottom: 16px;',
    '  }',
    '}',
  ].join('\n');
  document.head.appendChild(style);

  var chatIconSvg =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#12110f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  var closeIconSvg =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#12110f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  var btn = document.createElement('button');
  btn.id = 'amigo-widget-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Відкрити онлайн-консультанта');
  btn.innerHTML = chatIconSvg;

  var box = document.createElement('div');
  box.id = 'amigo-widget-box';

  var iframeLoaded = false;
  var isOpen = false;

  btn.addEventListener('click', function () {
    isOpen = !isOpen;
    if (isOpen) {
      if (!iframeLoaded) {
        var iframe = document.createElement('iframe');
        iframe.src = iframeSrc;
        iframe.title = 'amiGo Консультант';
        box.appendChild(iframe);
        iframeLoaded = true;
      }
      box.classList.add('amigo-open');
      btn.innerHTML = closeIconSvg;
    } else {
      box.classList.remove('amigo-open');
      btn.innerHTML = chatIconSvg;
    }
  });

  document.body.appendChild(box);
  document.body.appendChild(btn);
})();