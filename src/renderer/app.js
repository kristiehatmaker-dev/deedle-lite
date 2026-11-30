(() => {
  'use strict';

  /* ========================================================================
     1. Dual-Runtime Bridge (Electron IPC + Web Preview HTTP Fallback)
     ======================================================================== */
  const isElectron = Boolean(window.deeplBridge && window.deeplBridge.isElectron);

  async function postJson(url, body = {}) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return res.json();
  }

  const bridge = isElectron
    ? window.deeplBridge
    : {
        isElectron: false,
        platform: 'web',
        getConfig: async () => {
          const res = await fetch('/api/config');
          return res.json();
        },
        saveConfig: (patch) => postJson('/api/config', patch),
        translate: (payload) => postJson('/api/translate', payload),
        getUsage: (payload) => postJson('/api/usage', payload),
        getLanguages: (payload) => postJson('/api/languages', payload),
        toggleStarHistory: (id) => postJson('/api/history/star', { id }),
        deleteHistoryItem: (id) => postJson('/api/history/delete', { id }),
        clearHistory: (keepStarred) => postJson('/api/history/clear', { keepStarred }),
        readClipboard: async () => {
          if (navigator.clipboard && navigator.clipboard.readText) {
            return navigator.clipboard.readText();
          }
          return '';
        },
        writeClipboard: async (text) => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
          }
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          return true;
        },
        minimizeWindow: async () => {},
        toggleMaximizeWindow: async () => false,
        closeWindow: async () => {},
        setAlwaysOnTop: async () => false,
        onShortcutTranslate: (callback) => {
          if (typeof EventSource === 'undefined') return () => {};
          try {
            const es = new EventSource('/api/events');
            es.addEventListener('translate', (ev) => {
              try {
                const parsed = JSON.parse(ev.data);
                if (parsed && typeof parsed.text === 'string') {
                  callback(parsed.text);
                }
              } catch (_) {}
            });
            es.onerror = () => {
              // Close cleanly if endpoint is not present
              if (es.readyState === EventSource.CLOSED) es.close();
            };
            return () => es.close();
          } catch (_) {
            return () => {};
          }
        },
        onOpenSettings: () => () => {},
        onWindowStateChange: () => () => {}
      };

  /* ========================================================================
     2. Language Catalog & Localization
     ======================================================================== */
  const LANG_NAMES_ZH = {
    AUTO: '自动检测',
    ZH: '中文',
    'ZH-HANS': '中文 (简体)',
    'ZH-HANT': '中文 (繁体)',
    EN: '英语',
    'EN-US': '英语 (美式)',
    'EN-GB': '英语 (英式)',
    JA: '日语',
    KO: '韩语',
    DE: '德语',
    FR: '法语',
    ES: '西班牙语',
    RU: '俄语',
    IT: '意大利语',
    'PT-BR': '葡萄牙语 (巴西)',
    'PT-PT': '葡萄牙语 (欧洲)',
    PT: '葡萄牙语',
    NL: '荷兰语',
    PL: '波兰语',
    AR: '阿拉伯语',
    TR: '土耳其语',
    VI: '越南语',
    TH: '泰语',
    ID: '印尼语',
    MS: '马来语',
    HI: '印地语',
    UK: '乌克兰语',
    CS: '捷克语',
    SV: '瑞典语',
    DA: '丹麦语',
    FI: '芬兰语',
    NB: '挪威语',
    EL: '希腊语',
    HU: '匈牙利语',
    RO: '罗马尼亚语',
    BG: '保加利亚语',
    SK: '斯洛伐克语',
    HE: '希伯来语',
    FA: '波斯语',
    LA: '拉丁语'
  };

  const DEFAULT_SOURCE_LANGS = [
    { language: 'AUTO', name: 'Auto Detect' },
    { language: 'EN', name: 'English' },
    { language: 'ZH', name: 'Chinese' },
    { language: 'JA', name: 'Japanese' },
    { language: 'KO', name: 'Korean' },
    { language: 'DE', name: 'German' },
    { language: 'FR', name: 'French' },
    { language: 'ES', name: 'Spanish' },
    { language: 'RU', name: 'Russian' },
    { language: 'IT', name: 'Italian' },
    { language: 'PT', name: 'Portuguese' },
    { language: 'NL', name: 'Dutch' },
    { language: 'PL', name: 'Polish' },
    { language: 'AR', name: 'Arabic' },
    { language: 'TR', name: 'Turkish' },
    { language: 'VI', name: 'Vietnamese' },
    { language: 'TH', name: 'Thai' },
    { language: 'ID', name: 'Indonesian' },
    { language: 'UK', name: 'Ukrainian' },
    { language: 'SV', name: 'Swedish' }
  ];

  const DEFAULT_TARGET_LANGS = [
    { language: 'ZH-HANS', name: 'Chinese (simplified)', supports_formality: false },
    { language: 'ZH-HANT', name: 'Chinese (traditional)', supports_formality: false },
    { language: 'EN-US', name: 'English (American)', supports_formality: false },
    { language: 'EN-GB', name: 'English (British)', supports_formality: false },
    { language: 'JA', name: 'Japanese', supports_formality: true },
    { language: 'KO', name: 'Korean', supports_formality: false },
    { language: 'DE', name: 'German', supports_formality: true },
    { language: 'FR', name: 'French', supports_formality: true },
    { language: 'ES', name: 'Spanish', supports_formality: true },
    { language: 'RU', name: 'Russian', supports_formality: true },
    { language: 'IT', name: 'Italian', supports_formality: true },
    { language: 'PT-BR', name: 'Portuguese (Brazilian)', supports_formality: true },
    { language: 'PT-PT', name: 'Portuguese (European)', supports_formality: true },
    { language: 'NL', name: 'Dutch', supports_formality: true },
    { language: 'PL', name: 'Polish', supports_formality: true },
    { language: 'AR', name: 'Arabic', supports_formality: false },
    { language: 'TR', name: 'Turkish', supports_formality: false },
    { language: 'VI', name: 'Vietnamese', supports_formality: false },
    { language: 'TH', name: 'Thai', supports_formality: false },
    { language: 'ID', name: 'Indonesian', supports_formality: false },
    { language: 'UK', name: 'Ukrainian', supports_formality: false },
    { language: 'SV', name: 'Swedish', supports_formality: false }
  ];

  const PINNED_SOURCE_CODES = ['AUTO', 'EN', 'ZH', 'JA'];
  const PINNED_TARGET_CODES = ['ZH-HANS', 'EN-US', 'JA'];

  function getLangLabel(code, fallbackName = '') {
    const upper = String(code || '').toUpperCase();
    return LANG_NAMES_ZH[upper] || fallbackName || upper;
  }

  /* ========================================================================
     3. Application State & DOM Elements
     ======================================================================== */
  const state = {
    config: {
      apiKey: '',
      customEndpoint: '',
      sourceLang: 'AUTO',
      targetLang: 'ZH-HANS',
      secondaryTargetLang: 'EN-US',
      smartAutoFlip: true,
      autoTranslate: true,
      debounceMs: 550,
      autoCopyResult: false,
      cleanPdfNewlinesOnPaste: false,
      preserveFormatting: true,
      formality: 'default',
      theme: 'light',
      layoutMode: 'horizontal',
      alwaysOnTop: false,
      closeToTray: true,
      shortcutTranslateClipboard: 'Alt+D',
      shortcutToggleWindow: 'Alt+Shift+D',
      history: []
    },
    sourceLangs: [...DEFAULT_SOURCE_LANGS],
    targetLangs: [...DEFAULT_TARGET_LANGS],
    detectedSourceLang: '',
    effectiveTargetLang: 'ZH-HANS',
    translatedText: '',
    isEditingTarget: false,
    langPopoverMode: null, // 'source' | 'target' | null
    historyStarredOnly: false,
    usage: null,
    debounceTimer: null,
    requestSeq: 0,
    toastTimer: null
  };

  const el = {
    appShell: document.getElementById('appShell'),
    apiStatusPill: document.getElementById('apiStatusPill'),
    apiStatusText: document.getElementById('apiStatusText'),
    btnToggleHistory: document.getElementById('btnToggleHistory'),
    historyCountBadge: document.getElementById('historyCountBadge'),
    btnToggleLayout: document.getElementById('btnToggleLayout'),
    iconLayoutHorizontal: document.getElementById('iconLayoutHorizontal'),
    iconLayoutVertical: document.getElementById('iconLayoutVertical'),
    labelLayoutMode: document.getElementById('labelLayoutMode'),
    btnToggleTheme: document.getElementById('btnToggleTheme'),
    iconThemeSun: document.getElementById('iconThemeSun'),
    iconThemeMoon: document.getElementById('iconThemeMoon'),
    btnPinWindow: document.getElementById('btnPinWindow'),
    btnOpenSettings: document.getElementById('btnOpenSettings'),
    btnWinMinimize: document.getElementById('btnWinMinimize'),
    btnWinMaximize: document.getElementById('btnWinMaximize'),
    btnWinClose: document.getElementById('btnWinClose'),

    missingKeyBanner: document.getElementById('missingKeyBanner'),
    btnBannerOpenKey: document.getElementById('btnBannerOpenKey'),

    sourceQuickTabs: document.getElementById('sourceQuickTabs'),
    targetQuickTabs: document.getElementById('targetQuickTabs'),
    btnMoreSourceLang: document.getElementById('btnMoreSourceLang'),
    btnMoreTargetLang: document.getElementById('btnMoreTargetLang'),
    btnSwapLangs: document.getElementById('btnSwapLangs'),
    autoFlipBadge: document.getElementById('autoFlipBadge'),
    selectFormality: document.getElementById('selectFormality'),

    langPopover: document.getElementById('langPopover'),
    langSearchInput: document.getElementById('langSearchInput'),
    btnCloseLangPopover: document.getElementById('btnCloseLangPopover'),
    langGrid: document.getElementById('langGrid'),

    sourceInput: document.getElementById('sourceInput'),
    btnClearSource: document.getElementById('btnClearSource'),
    btnPasteTranslate: document.getElementById('btnPasteTranslate'),
    btnCleanNewlines: document.getElementById('btnCleanNewlines'),
    btnSpeakSource: document.getElementById('btnSpeakSource'),
    sourceCharCount: document.getElementById('sourceCharCount'),
    btnManualTranslate: document.getElementById('btnManualTranslate'),

    targetPane: document.getElementById('targetPane'),
    targetErrorBox: document.getElementById('targetErrorBox'),
    targetErrorText: document.getElementById('targetErrorText'),
    btnErrorOpenKey: document.getElementById('btnErrorOpenKey'),
    btnErrorRetry: document.getElementById('btnErrorRetry'),
    targetDisplay: document.getElementById('targetDisplay'),
    translatingLoader: document.getElementById('translatingLoader'),
    targetParagraphs: document.getElementById('targetParagraphs'),
    targetEditArea: document.getElementById('targetEditArea'),
    translateMetaStat: document.getElementById('translateMetaStat'),
    btnSpeakTarget: document.getElementById('btnSpeakTarget'),
    btnToggleEditTarget: document.getElementById('btnToggleEditTarget'),
    btnCopyTarget: document.getElementById('btnCopyTarget'),
    copyBtnLabel: document.getElementById('copyBtnLabel'),

    historyDrawerBackdrop: document.getElementById('historyDrawerBackdrop'),
    btnCloseHistory: document.getElementById('btnCloseHistory'),
    btnFilterAllHistory: document.getElementById('btnFilterAllHistory'),
    btnFilterStarredHistory: document.getElementById('btnFilterStarredHistory'),
    btnClearHistory: document.getElementById('btnClearHistory'),
    historyList: document.getElementById('historyList'),

    settingsModalBackdrop: document.getElementById('settingsModalBackdrop'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    detectedPlanBadge: document.getElementById('detectedPlanBadge'),
    inputApiKey: document.getElementById('inputApiKey'),
    btnToggleKeyVisibility: document.getElementById('btnToggleKeyVisibility'),
    btnTestApiKey: document.getElementById('btnTestApiKey'),
    quotaBox: document.getElementById('quotaBox'),
    quotaSummaryText: document.getElementById('quotaSummaryText'),
    quotaNumbersText: document.getElementById('quotaNumbersText'),
    quotaBarFill: document.getElementById('quotaBarFill'),
    inputCustomEndpoint: document.getElementById('inputCustomEndpoint'),
    selectLayoutMode: document.getElementById('selectLayoutMode'),
    chkAutoTranslate: document.getElementById('chkAutoTranslate'),
    chkSmartAutoFlip: document.getElementById('chkSmartAutoFlip'),
    chkAutoCopyResult: document.getElementById('chkAutoCopyResult'),
    chkCleanPdfNewlines: document.getElementById('chkCleanPdfNewlines'),
    desktopSettingsSection: document.getElementById('desktopSettingsSection'),
    inputShortcutClipboard: document.getElementById('inputShortcutClipboard'),
    inputShortcutToggle: document.getElementById('inputShortcutToggle'),
    chkCloseToTray: document.getElementById('chkCloseToTray'),
    settingsFeedback: document.getElementById('settingsFeedback'),
    btnCancelSettings: document.getElementById('btnCancelSettings'),
    btnSaveSettings: document.getElementById('btnSaveSettings'),

    toast: document.getElementById('toast')
  };

  /* ========================================================================
     4. UI Helpers & Theme / Layout / Typography Adaptation
     ======================================================================== */
  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.classList.remove('visible');
    }, 2100);
  }

  function applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    el.iconThemeSun.hidden = next !== 'dark';
    el.iconThemeMoon.hidden = next === 'dark';
    try {
      localStorage.setItem('deedle_theme', next);
    } catch (_) {}
  }

  function applyLayout(layoutMode) {
    const next = layoutMode === 'vertical' ? 'vertical' : 'horizontal';
    document.documentElement.setAttribute('data-layout', next);
    if (el.iconLayoutHorizontal && el.iconLayoutVertical && el.labelLayoutMode) {
      el.iconLayoutHorizontal.hidden = next === 'vertical';
      el.iconLayoutVertical.hidden = next !== 'vertical';
      el.labelLayoutMode.textContent = next === 'vertical' ? '上下' : '左右';
      el.btnToggleLayout.title =
        next === 'vertical'
          ? '当前：上下分栏 · 点击切换为左右分栏 (Ctrl+L)'
          : '当前：左右分栏 · 点击切换为上下分栏 (Ctrl+L)';
    }
    try {
      localStorage.setItem('deedle_layout_mode', next);
    } catch (_) {}
  }

  async function toggleLayoutMode() {
    const next = state.config.layoutMode === 'vertical' ? 'horizontal' : 'vertical';
    state.config.layoutMode = next;
    applyLayout(next);
    await bridge.saveConfig({ layoutMode: next });
    showToast(
      next === 'vertical'
        ? '已切换为上下布局（下次打开自动保持）'
        : '已切换为左右布局（下次打开自动保持）'
    );
  }

  function updateAdaptiveFontSize(text) {
    const len = text.trim().length;
    const lineCount = text.split('\n').length;
    let cls = 'size-medium';
    if (len > 0 && len <= 36 && lineCount === 1) {
      cls = 'size-word';
    } else if (len > 180 || lineCount > 4) {
      cls = 'size-long';
    }

    for (const node of [el.sourceInput, el.targetDisplay, el.targetEditArea]) {
      node.classList.remove('size-word', 'size-medium', 'size-long');
      node.classList.add(cls);
    }
  }

  function formatCharStats(text) {
    const raw = String(text || '');
    const chars = raw.length;
    if (!raw.trim()) return '0 字符';
    const cjkMatches = raw.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
    const latinWords = raw
      .replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const units = (cjkMatches ? cjkMatches.length : 0) + latinWords.length;
    return `${units} 词/字 · ${chars.toLocaleString()} 字符`;
  }

  function cleanBrokenLines(text) {
    return String(text || '')
      .replace(/\r\n/g, '\n')
      // Preserve intentional blank-line paragraph breaks
      .split(/\n{2,}/)
      .map((para) => {
        const lines = para
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length <= 1) return para.trim();
        let merged = lines[0];
        for (let i = 1; i < lines.length; i++) {
          const prevChar = merged.slice(-1);
          const nextChar = lines[i][0] || '';
          // Handle hyphenated word breaks at end of PDF line
          if (/[a-zA-Z]-$/.test(merged) && /^[a-z]/.test(lines[i])) {
            merged = merged.slice(0, -1) + lines[i];
          } else if (
            /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(prevChar) &&
            /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(nextChar)
          ) {
            merged += lines[i];
          } else {
            merged += ' ' + lines[i];
          }
        }
        return merged;
      })
      .join('\n\n');
  }

  function resolveEffectiveTargetLang(text) {
    const chosenTarget = state.config.targetLang || 'ZH-HANS';
    if (state.config.sourceLang !== 'AUTO' || !state.config.smartAutoFlip) {
      return { lang: chosenTarget, flipped: false };
    }

    const sample = String(text || '').trim();
    if (!sample) return { lang: chosenTarget, flipped: false };

    const hasHan = /[\u4e00-\u9fff]/.test(sample);
    const hasKana = /[\u3040-\u30ff]/.test(sample);
    const hasHangul = /[\uac00-\ud7af]/.test(sample);

    // Predominantly Chinese input while target is also Chinese -> flip to English (or secondaryTargetLang)
    if (hasHan && !hasKana && !hasHangul && chosenTarget.startsWith('ZH')) {
      const alt = state.config.secondaryTargetLang && !state.config.secondaryTargetLang.startsWith('ZH')
        ? state.config.secondaryTargetLang
        : 'EN-US';
      return { lang: alt, flipped: true };
    }

    // Pure ASCII English input while target is English -> flip to Simplified Chinese
    const hasAsciiWords = /[a-zA-Z]{2,}/.test(sample);
    const hasNonAsciiLetters = /[^\x00-\x7F\u2010-\u2027\u2030-\u205E]/.test(sample);
    if (hasAsciiWords && !hasNonAsciiLetters && chosenTarget.startsWith('EN')) {
      return { lang: 'ZH-HANS', flipped: true };
    }

    return { lang: chosenTarget, flipped: false };
  }

  /* ========================================================================
     5. Rendering Language Tabs, Popover & Formality
     ======================================================================== */
  function renderLanguageBar() {
    // Source Tabs
    const activeSource = state.config.sourceLang || 'AUTO';
    const sourceTabCodes = [...PINNED_SOURCE_CODES];
    if (!sourceTabCodes.includes(activeSource)) {
      sourceTabCodes.push(activeSource);
    }

    el.sourceQuickTabs.innerHTML = '';
    for (const code of sourceTabCodes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-tab${code === activeSource ? ' active' : ''}`;
      if (code === 'AUTO' && activeSource === 'AUTO' && state.detectedSourceLang) {
        btn.textContent = `自动检测 (${getLangLabel(state.detectedSourceLang)})`;
      } else {
        const entry = state.sourceLangs.find((l) => l.language === code);
        btn.textContent = getLangLabel(code, entry ? entry.name : '');
      }
      btn.addEventListener('click', () => selectSourceLang(code));
      el.sourceQuickTabs.appendChild(btn);
    }

    // Target Tabs
    const activeTarget = state.config.targetLang || 'ZH-HANS';
    const targetTabCodes = [...PINNED_TARGET_CODES];
    if (!targetTabCodes.includes(activeTarget)) {
      targetTabCodes.push(activeTarget);
    }

    el.targetQuickTabs.innerHTML = '';
    for (const code of targetTabCodes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-tab${code === activeTarget ? ' active' : ''}`;
      const entry = state.targetLangs.find((l) => l.language === code);
      btn.textContent = getLangLabel(code, entry ? entry.name : '');
      btn.addEventListener('click', () => selectTargetLang(code));
      el.targetQuickTabs.appendChild(btn);
    }

    updateFormalityVisibility();
  }

  function updateFormalityVisibility() {
    const effCode = state.effectiveTargetLang || state.config.targetLang;
    const entry = state.targetLangs.find((l) => l.language === effCode);
    const supports = Boolean(entry && entry.supports_formality);
    el.selectFormality.hidden = !supports;
    el.selectFormality.value = state.config.formality || 'default';
  }

  function openLangPopover(mode) {
    if (state.langPopoverMode === mode && !el.langPopover.hidden) {
      closeLangPopover();
      return;
    }
    state.langPopoverMode = mode;
    el.langPopover.hidden = false;
    el.btnMoreSourceLang.classList.toggle('open', mode === 'source');
    el.btnMoreTargetLang.classList.toggle('open', mode === 'target');
    el.langSearchInput.value = '';
    renderLangPopoverOptions('');
    setTimeout(() => el.langSearchInput.focus(), 20);
  }

  function closeLangPopover() {
    state.langPopoverMode = null;
    el.langPopover.hidden = true;
    el.btnMoreSourceLang.classList.remove('open');
    el.btnMoreTargetLang.classList.remove('open');
  }

  function renderLangPopoverOptions(query) {
    const q = String(query || '').trim().toLowerCase();
    const isSource = state.langPopoverMode === 'source';
    const list = isSource
      ? [{ language: 'AUTO', name: 'Auto Detect' }, ...state.sourceLangs.filter((l) => l.language !== 'AUTO')]
      : state.targetLangs;
    const currentCode = isSource ? state.config.sourceLang : state.config.targetLang;

    const filtered = list.filter((item) => {
      if (!q) return true;
      const zhName = getLangLabel(item.language, item.name).toLowerCase();
      return (
        item.language.toLowerCase().includes(q) ||
        String(item.name || '').toLowerCase().includes(q) ||
        zhName.includes(q)
      );
    });

    el.langGrid.innerHTML = '';
    for (const item of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-option${item.language === currentCode ? ' selected' : ''}`;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = getLangLabel(item.language, item.name);

      const codeSpan = document.createElement('span');
      codeSpan.className = 'lang-code-hint';
      codeSpan.textContent = item.language === 'AUTO' ? '' : item.language;

      btn.appendChild(nameSpan);
      btn.appendChild(codeSpan);
      btn.addEventListener('click', () => {
        if (isSource) {
          selectSourceLang(item.language);
        } else {
          selectTargetLang(item.language);
        }
        closeLangPopover();
      });
      el.langGrid.appendChild(btn);
    }
  }

  async function selectSourceLang(code) {
    state.config.sourceLang = code;
    if (code !== 'AUTO') {
      state.detectedSourceLang = '';
    }
    renderLanguageBar();
    await bridge.saveConfig({ sourceLang: code });
    if (el.sourceInput.value.trim()) {
      performTranslation();
    }
  }

  async function selectTargetLang(code) {
    const prevTarget = state.config.targetLang;
    state.config.targetLang = code;
    if (prevTarget && prevTarget.split('-')[0] !== code.split('-')[0]) {
      state.config.secondaryTargetLang = prevTarget;
    }
    state.effectiveTargetLang = code;
    el.autoFlipBadge.hidden = true;
    renderLanguageBar();
    await bridge.saveConfig({
      targetLang: code,
      secondaryTargetLang: state.config.secondaryTargetLang
    });
    if (el.sourceInput.value.trim()) {
      performTranslation();
    }
  }

  function mapSourceToTargetCode(srcCode) {
    const base = String(srcCode || '').toUpperCase().split('-')[0];
    if (base === 'EN') return 'EN-US';
    if (base === 'ZH') return 'ZH-HANS';
    if (base === 'PT') return 'PT-BR';
    const match = state.targetLangs.find((t) => t.language === base || t.language.startsWith(`${base}-`));
    return match ? match.language : 'EN-US';
  }

  function mapTargetToSourceCode(tgtCode) {
    return String(tgtCode || 'EN').toUpperCase().split('-')[0];
  }

  async function swapLanguagesAndText() {
    el.btnSwapLangs.classList.add('rotating');
    setTimeout(() => el.btnSwapLangs.classList.remove('rotating'), 260);

    const currentSourceCode =
      state.config.sourceLang === 'AUTO'
        ? state.detectedSourceLang || 'EN'
        : state.config.sourceLang;
    const currentTargetCode = state.effectiveTargetLang || state.config.targetLang || 'ZH-HANS';

    const nextSource = mapTargetToSourceCode(currentTargetCode);
    const nextTarget = mapSourceToTargetCode(currentSourceCode);

    state.config.sourceLang = nextSource;
    state.config.targetLang = nextTarget;
    state.effectiveTargetLang = nextTarget;
    state.detectedSourceLang = '';
    el.autoFlipBadge.hidden = true;

    const currentOutput = state.isEditingTarget
      ? el.targetEditArea.value
      : state.translatedText;

    if (currentOutput && currentOutput.trim()) {
      el.sourceInput.value = currentOutput;
      onSourceTextChanged(false);
    }

    renderLanguageBar();
    await bridge.saveConfig({
      sourceLang: nextSource,
      targetLang: nextTarget
    });

    if (el.sourceInput.value.trim()) {
      performTranslation();
    }
  }

  /* ========================================================================
     6. Core Translation Execution & Output Rendering
     ======================================================================== */
  function renderTargetParagraphs(text) {
    el.targetParagraphs.innerHTML = '';
    if (!text) {
      const ph = document.createElement('span');
      ph.className = 'target-placeholder';
      ph.textContent = '译文将显示在这里';
      el.targetParagraphs.appendChild(ph);
      el.targetPane.classList.remove('has-content');
      return;
    }

    el.targetPane.classList.add('has-content');
    const lines = String(text).split('\n');
    for (const line of lines) {
      if (!line.trim()) {
        const spacer = document.createElement('div');
        spacer.className = 'translated-spacer';
        el.targetParagraphs.appendChild(spacer);
      } else {
        const p = document.createElement('p');
        p.className = 'translated-para';
        p.textContent = line;
        el.targetParagraphs.appendChild(p);
      }
    }
  }

  function updateTargetControlsState() {
    const hasResult = Boolean(state.translatedText && state.translatedText.trim());
    el.btnCopyTarget.disabled = !hasResult;
    el.btnSpeakTarget.disabled = !hasResult;
    el.btnToggleEditTarget.disabled = !hasResult;
  }

  function setTargetEditMode(editing) {
    state.isEditingTarget = Boolean(editing);
    el.btnToggleEditTarget.classList.toggle('active', state.isEditingTarget);
    if (state.isEditingTarget) {
      el.targetEditArea.value = state.translatedText;
      el.targetDisplay.hidden = true;
      el.targetEditArea.hidden = false;
      el.targetEditArea.focus();
    } else {
      state.translatedText = el.targetEditArea.value;
      renderTargetParagraphs(state.translatedText);
      el.targetEditArea.hidden = true;
      el.targetDisplay.hidden = false;
    }
  }

  async function performTranslation() {
    clearTimeout(state.debounceTimer);
    const rawText = el.sourceInput.value;

    if (!rawText.trim()) {
      state.translatedText = '';
      state.detectedSourceLang = '';
      el.targetErrorBox.hidden = true;
      el.translatingLoader.hidden = true;
      el.translateMetaStat.textContent = '';
      el.autoFlipBadge.hidden = true;
      if (state.isEditingTarget) setTargetEditMode(false);
      renderTargetParagraphs('');
      updateTargetControlsState();
      renderLanguageBar();
      return;
    }

    if (!state.config.apiKey) {
      el.targetErrorBox.hidden = false;
      el.targetErrorText.textContent = '尚未配置 DeepL API 密钥。请点击右上角「API 密钥」填入你的密钥后再翻译。';
      return;
    }

    const seq = ++state.requestSeq;
    const { lang: effectiveTarget, flipped } = resolveEffectiveTargetLang(rawText);
    state.effectiveTargetLang = effectiveTarget;

    if (flipped) {
      el.autoFlipBadge.textContent = `自动互译 → ${getLangLabel(effectiveTarget)}`;
      el.autoFlipBadge.hidden = false;
    } else {
      el.autoFlipBadge.hidden = true;
    }
    updateFormalityVisibility();

    const targetEntry = state.targetLangs.find((l) => l.language === effectiveTarget);
    const effectiveFormality =
      targetEntry && targetEntry.supports_formality ? state.config.formality : 'default';

    el.targetErrorBox.hidden = true;
    el.translatingLoader.hidden = false;
    if (state.isEditingTarget) {
      setTargetEditMode(false);
    }

    const res = await bridge.translate({
      text: rawText,
      sourceLang: state.config.sourceLang,
      targetLang: effectiveTarget,
      formality: effectiveFormality,
      preserveFormatting: state.config.preserveFormatting
    });

    if (seq !== state.requestSeq) return;
    el.translatingLoader.hidden = true;

    if (!res || !res.ok) {
      el.targetErrorBox.hidden = false;
      el.targetErrorText.textContent = (res && res.error) || '翻译请求失败，请检查网络连接或 API 密钥。';
      return;
    }

    const { text, detectedSourceLang, elapsedMs, history } = res.data;
    state.translatedText = text || '';
    state.detectedSourceLang = detectedSourceLang || '';
    if (Array.isArray(history)) {
      state.config.history = history;
      updateHistoryBadge();
    }

    renderTargetParagraphs(state.translatedText);
    updateTargetControlsState();
    renderLanguageBar();

    const srcCode = state.detectedSourceLang || state.config.sourceLang;
    el.translateMetaStat.textContent = `${srcCode} → ${effectiveTarget} · ${elapsedMs}ms`;

    if (state.config.autoCopyResult && state.translatedText.trim()) {
      await bridge.writeClipboard(state.translatedText);
      showToast('已自动复制译文到剪贴板');
    }

    // Refresh usage silently in background occasionally
    refreshQuotaSilently();
  }

  function onSourceTextChanged(scheduleAutoTranslate = true) {
    const val = el.sourceInput.value;
    const hasText = Boolean(val.trim());
    el.btnClearSource.hidden = !val.length;
    el.btnCleanNewlines.disabled = !hasText;
    el.btnSpeakSource.disabled = !hasText;
    el.sourceCharCount.textContent = formatCharStats(val);
    updateAdaptiveFontSize(val);

    clearTimeout(state.debounceTimer);
    if (!hasText) {
      performTranslation();
      return;
    }

    if (scheduleAutoTranslate && state.config.autoTranslate) {
      state.debounceTimer = setTimeout(() => {
        performTranslation();
      }, Number(state.config.debounceMs) || 550);
    }
  }

  /* ========================================================================
     7. API Key Status, Quota & Settings Modal
     ======================================================================== */
  function updateApiStatusPill() {
    const hasKey = Boolean(state.config.apiKey && state.config.apiKey.trim());
    el.missingKeyBanner.hidden = hasKey;

    if (!hasKey) {
      el.apiStatusPill.className = 'api-pill unconfigured';
      el.apiStatusText.textContent = '未配置 API 密钥 · 点击填写';
      return;
    }

    el.apiStatusPill.className = 'api-pill configured';
    if (state.usage && state.usage.characterLimit > 0) {
      const pct = Math.min(
        100,
        ((state.usage.characterCount / state.usage.characterLimit) * 100).toFixed(1)
      );
      const planLabel = state.usage.planType === 'FREE' ? 'Free' : 'Pro';
      el.apiStatusText.textContent = `${planLabel} · 已用 ${pct}% (${state.usage.characterCount.toLocaleString()} / ${state.usage.characterLimit.toLocaleString()})`;
    } else {
      const isFree = state.config.apiKey.trim().endsWith(':fx');
      el.apiStatusText.textContent = isFree ? 'API Free 已配置' : 'API Pro 已配置';
    }
  }

  async function refreshQuotaSilently() {
    if (!state.config.apiKey) return;
    const res = await bridge.getUsage({});
    if (res && res.ok && res.data) {
      state.usage = res.data;
      updateApiStatusPill();
    }
  }

  async function refreshSupportedLanguages() {
    if (!state.config.apiKey) return;
    const res = await bridge.getLanguages({});
    if (res && res.ok && res.data) {
      if (Array.isArray(res.data.source) && res.data.source.length > 0) {
        state.sourceLangs = [
          { language: 'AUTO', name: 'Auto Detect' },
          ...res.data.source
        ];
      }
      if (Array.isArray(res.data.target) && res.data.target.length > 0) {
        state.targetLangs = res.data.target;
      }
      renderLanguageBar();
    }
  }

  function updateModalPlanBadge() {
    const rawKey = el.inputApiKey.value.trim();
    const customEp = el.inputCustomEndpoint.value.trim();
    if (!rawKey) {
      el.detectedPlanBadge.textContent = '等待输入密钥';
      return;
    }
    if (customEp) {
      el.detectedPlanBadge.textContent = '自定义节点';
    } else if (rawKey.endsWith(':fx')) {
      el.detectedPlanBadge.textContent = '自动识别：DeepL API Free (api-free.deepl.com)';
    } else {
      el.detectedPlanBadge.textContent = '自动识别：DeepL API Pro (api.deepl.com)';
    }
  }

  function renderQuotaBox(usage) {
    if (!usage || !usage.characterLimit) {
      el.quotaBox.hidden = true;
      return;
    }
    el.quotaBox.hidden = false;
    const ratio = Math.min(100, (usage.characterCount / usage.characterLimit) * 100);
    const remaining = Math.max(0, usage.characterLimit - usage.characterCount);
    el.quotaSummaryText.textContent = `密钥验证成功（剩余 ${remaining.toLocaleString()} 字符可用）`;
    el.quotaNumbersText.textContent = `${usage.characterCount.toLocaleString()} / ${usage.characterLimit.toLocaleString()} (${ratio.toFixed(1)}%)`;
    el.quotaBarFill.style.width = `${ratio}%`;
  }

  function openSettingsModal(focusKeyInput = false) {
    el.inputApiKey.value = state.config.apiKey || '';
    el.inputApiKey.type = 'password';
    el.btnToggleKeyVisibility.textContent = '显示';
    el.inputCustomEndpoint.value = state.config.customEndpoint || '';
    if (el.selectLayoutMode) {
      el.selectLayoutMode.value =
        state.config.layoutMode === 'vertical' ? 'vertical' : 'horizontal';
    }
    el.chkAutoTranslate.checked = Boolean(state.config.autoTranslate);
    el.chkSmartAutoFlip.checked = Boolean(state.config.smartAutoFlip);
    el.chkAutoCopyResult.checked = Boolean(state.config.autoCopyResult);
    el.chkCleanPdfNewlines.checked = Boolean(state.config.cleanPdfNewlinesOnPaste);
    el.inputShortcutClipboard.value = state.config.shortcutTranslateClipboard || 'Alt+D';
    el.inputShortcutToggle.value = state.config.shortcutToggleWindow || 'Alt+Shift+D';
    el.chkCloseToTray.checked = Boolean(state.config.closeToTray);
    el.settingsFeedback.textContent = '';

    updateModalPlanBadge();
    if (state.usage && state.config.apiKey) {
      renderQuotaBox(state.usage);
    } else {
      el.quotaBox.hidden = true;
    }

    el.settingsModalBackdrop.hidden = false;
    if (focusKeyInput || !state.config.apiKey) {
      setTimeout(() => el.inputApiKey.focus(), 30);
    }
  }

  function closeSettingsModal() {
    el.settingsModalBackdrop.hidden = true;
  }

  async function testApiKeyInModal() {
    const candidateKey = el.inputApiKey.value.trim();
    const candidateEndpoint = el.inputCustomEndpoint.value.trim();
    if (!candidateKey) {
      el.settingsFeedback.style.color = 'var(--status-err)';
      el.settingsFeedback.textContent = '请先粘贴 DeepL API 密钥。';
      el.inputApiKey.focus();
      return;
    }

    el.btnTestApiKey.disabled = true;
    el.btnTestApiKey.textContent = '连接验证中…';
    el.settingsFeedback.style.color = 'var(--text-muted)';
    el.settingsFeedback.textContent = '正在向 DeepL 服务器查询密钥状态与本月额度…';

    const res = await bridge.getUsage({
      apiKey: candidateKey,
      customEndpoint: candidateEndpoint
    });

    el.btnTestApiKey.disabled = false;
    el.btnTestApiKey.textContent = '测试并查额度';

    if (!res || !res.ok) {
      el.quotaBox.hidden = true;
      el.settingsFeedback.style.color = 'var(--status-err)';
      el.settingsFeedback.textContent = (res && res.error) || '密钥验证失败，请检查密钥内容。';
      return;
    }

    renderQuotaBox(res.data);
    el.settingsFeedback.style.color = 'var(--status-ok)';
    el.settingsFeedback.textContent = 'API 密钥有效，点击「保存设置」即可生效。';
  }

  async function saveSettingsFromModal() {
    const chosenLayout =
      el.selectLayoutMode && el.selectLayoutMode.value === 'vertical'
        ? 'vertical'
        : 'horizontal';

    const patch = {
      apiKey: el.inputApiKey.value.trim(),
      customEndpoint: el.inputCustomEndpoint.value.trim(),
      layoutMode: chosenLayout,
      autoTranslate: el.chkAutoTranslate.checked,
      smartAutoFlip: el.chkSmartAutoFlip.checked,
      autoCopyResult: el.chkAutoCopyResult.checked,
      cleanPdfNewlinesOnPaste: el.chkCleanPdfNewlines.checked,
      shortcutTranslateClipboard: el.inputShortcutClipboard.value.trim(),
      shortcutToggleWindow: el.inputShortcutToggle.value.trim(),
      closeToTray: el.chkCloseToTray.checked
    };

    const res = await bridge.saveConfig(patch);
    if (res && res.ok && res.data) {
      state.config = res.data;
    } else {
      Object.assign(state.config, patch);
    }

    applyLayout(state.config.layoutMode);

    if (!state.config.apiKey) {
      state.usage = null;
    }

    updateApiStatusPill();
    closeSettingsModal();
    showToast('设置已保存');

    if (state.config.apiKey) {
      await Promise.all([refreshQuotaSilently(), refreshSupportedLanguages()]);
      if (el.sourceInput.value.trim()) {
        performTranslation();
      }
    }
  }

  /* ========================================================================
     8. History Drawer
     ======================================================================== */
  function updateHistoryBadge() {
    const count = Array.isArray(state.config.history) ? state.config.history.length : 0;
    el.historyCountBadge.hidden = count === 0;
    el.historyCountBadge.textContent = String(count);
  }

  function renderHistoryDrawer() {
    const items = Array.isArray(state.config.history) ? state.config.history : [];
    const filtered = state.historyStarredOnly ? items.filter((i) => i.starred) : items;

    el.btnFilterAllHistory.classList.toggle('active', !state.historyStarredOnly);
    el.btnFilterStarredHistory.classList.toggle('active', state.historyStarredOnly);

    el.historyList.innerHTML = '';
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'history-empty';
      empty.textContent = state.historyStarredOnly
        ? '暂无收藏的词条或段落'
        : '暂无翻译历史记录';
      el.historyList.appendChild(empty);
      return;
    }

    for (const item of filtered) {
      const card = document.createElement('div');
      card.className = 'history-card';

      const top = document.createElement('div');
      top.className = 'history-card-top';

      const langInfo = document.createElement('span');
      const srcLabel = getLangLabel(item.detectedSourceLang || item.sourceLang || 'AUTO');
      const tgtLabel = getLangLabel(item.targetLang || 'ZH-HANS');
      langInfo.textContent = `${srcLabel} → ${tgtLabel}`;

      const actions = document.createElement('div');
      actions.className = 'history-card-actions';

      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.className = `icon-mini-btn${item.starred ? ' starred' : ''}`;
      starBtn.title = item.starred ? '取消收藏' : '收藏词条';
      starBtn.textContent = item.starred ? '★' : '☆';
      starBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const res = await bridge.toggleStarHistory(item.id);
        if (res && res.ok) {
          state.config.history = res.data;
          renderHistoryDrawer();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-mini-btn';
      delBtn.title = '删除此条记录';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const res = await bridge.deleteHistoryItem(item.id);
        if (res && res.ok) {
          state.config.history = res.data;
          updateHistoryBadge();
          renderHistoryDrawer();
        }
      });

      actions.appendChild(starBtn);
      actions.appendChild(delBtn);
      top.appendChild(langInfo);
      top.appendChild(actions);

      const srcDiv = document.createElement('div');
      srcDiv.className = 'history-src';
      srcDiv.textContent = item.sourceText;

      const tgtDiv = document.createElement('div');
      tgtDiv.className = 'history-tgt';
      tgtDiv.textContent = item.translatedText;

      card.appendChild(top);
      card.appendChild(srcDiv);
      card.appendChild(tgtDiv);

      card.addEventListener('click', () => {
        el.sourceInput.value = item.sourceText;
        state.translatedText = item.translatedText;
        state.detectedSourceLang = item.detectedSourceLang || '';
        state.effectiveTargetLang = item.targetLang || state.config.targetLang;
        onSourceTextChanged(false);
        renderTargetParagraphs(state.translatedText);
        updateTargetControlsState();
        renderLanguageBar();
        el.historyDrawerBackdrop.hidden = true;
      });

      el.historyList.appendChild(card);
    }
  }

  /* ========================================================================
     9. Speech Synthesis (TTS)
     ======================================================================== */
  function speakText(text, langCode) {
    if (!('speechSynthesis' in window) || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const upper = String(langCode || '').toUpperCase();
    if (upper.startsWith('ZH')) utter.lang = upper === 'ZH-HANT' ? 'zh-TW' : 'zh-CN';
    else if (upper === 'EN-GB') utter.lang = 'en-GB';
    else if (upper.startsWith('EN')) utter.lang = 'en-US';
    else if (upper === 'JA') utter.lang = 'ja-JP';
    else if (upper === 'KO') utter.lang = 'ko-KR';
    else if (upper.startsWith('DE')) utter.lang = 'de-DE';
    else if (upper.startsWith('FR')) utter.lang = 'fr-FR';
    else if (upper.startsWith('ES')) utter.lang = 'es-ES';
    else if (upper === 'RU') utter.lang = 'ru-RU';
    window.speechSynthesis.speak(utter);
  }

  /* ========================================================================
     10. Event Listeners & Initialization
     ======================================================================== */
  function bindEvents() {
    // Source Editor Input & Paste
    el.sourceInput.addEventListener('input', () => onSourceTextChanged(true));
    el.sourceInput.addEventListener('paste', (e) => {
      if (!state.config.cleanPdfNewlinesOnPaste) return;
      const pasted = (e.clipboardData || window.clipboardData).getData('text');
      if (pasted && pasted.includes('\n')) {
        e.preventDefault();
        const cleaned = cleanBrokenLines(pasted);
        const start = el.sourceInput.selectionStart;
        const end = el.sourceInput.selectionEnd;
        const current = el.sourceInput.value;
        el.sourceInput.value = current.slice(0, start) + cleaned + current.slice(end);
        el.sourceInput.selectionStart = el.sourceInput.selectionEnd = start + cleaned.length;
        onSourceTextChanged(true);
      }
    });

    el.btnClearSource.addEventListener('click', () => {
      el.sourceInput.value = '';
      onSourceTextChanged(false);
      el.sourceInput.focus();
    });

    el.btnPasteTranslate.addEventListener('click', async () => {
      try {
        const clip = await bridge.readClipboard();
        if (!clip || !clip.trim()) {
          showToast('剪贴板为空');
          return;
        }
        el.sourceInput.value = state.config.cleanPdfNewlinesOnPaste
          ? cleanBrokenLines(clip)
          : clip;
        onSourceTextChanged(false);
        performTranslation();
      } catch (_) {
        showToast('请在输入框按 Ctrl+V 粘贴');
        el.sourceInput.focus();
      }
    });

    el.btnCleanNewlines.addEventListener('click', () => {
      if (!el.sourceInput.value.trim()) return;
      el.sourceInput.value = cleanBrokenLines(el.sourceInput.value);
      onSourceTextChanged(true);
      showToast('已合并段落内多余断行');
    });

    el.btnManualTranslate.addEventListener('click', () => performTranslation());

    el.btnSpeakSource.addEventListener('click', () => {
      const code = state.detectedSourceLang || state.config.sourceLang || 'EN';
      speakText(el.sourceInput.value, code);
    });

    el.btnSpeakTarget.addEventListener('click', () => {
      const out = state.isEditingTarget ? el.targetEditArea.value : state.translatedText;
      speakText(out, state.effectiveTargetLang || state.config.targetLang);
    });

    el.btnToggleEditTarget.addEventListener('click', () => {
      setTargetEditMode(!state.isEditingTarget);
    });

    el.btnCopyTarget.addEventListener('click', async () => {
      const out = state.isEditingTarget ? el.targetEditArea.value : state.translatedText;
      if (!out.trim()) return;
      await bridge.writeClipboard(out);
      el.copyBtnLabel.textContent = '✓ 已复制';
      showToast('译文已复制到剪贴板');
      setTimeout(() => {
        el.copyBtnLabel.textContent = '复制译文';
      }, 1500);
    });

    // Language Selection & Swap
    el.btnMoreSourceLang.addEventListener('click', () => openLangPopover('source'));
    el.btnMoreTargetLang.addEventListener('click', () => openLangPopover('target'));
    el.btnCloseLangPopover.addEventListener('click', () => closeLangPopover());
    el.langSearchInput.addEventListener('input', (e) => renderLangPopoverOptions(e.target.value));
    el.btnSwapLangs.addEventListener('click', () => swapLanguagesAndText());
    el.selectFormality.addEventListener('change', async (e) => {
      state.config.formality = e.target.value;
      await bridge.saveConfig({ formality: state.config.formality });
      if (el.sourceInput.value.trim()) performTranslation();
    });

    // Close popover when clicking outside
    document.addEventListener('click', (e) => {
      if (
        !el.langPopover.hidden &&
        !el.langPopover.contains(e.target) &&
        !el.btnMoreSourceLang.contains(e.target) &&
        !el.btnMoreTargetLang.contains(e.target)
      ) {
        closeLangPopover();
      }
    });

    // Header Actions
    el.apiStatusPill.addEventListener('click', () => openSettingsModal(true));
    el.btnOpenSettings.addEventListener('click', () => openSettingsModal(true));
    el.btnBannerOpenKey.addEventListener('click', () => openSettingsModal(true));
    el.btnErrorOpenKey.addEventListener('click', () => openSettingsModal(true));
    el.btnErrorRetry.addEventListener('click', () => performTranslation());

    if (el.btnToggleLayout) {
      el.btnToggleLayout.addEventListener('click', () => toggleLayoutMode());
    }

    el.btnToggleTheme.addEventListener('click', async () => {
      const next = state.config.theme === 'dark' ? 'light' : 'dark';
      state.config.theme = next;
      applyTheme(next);
      await bridge.saveConfig({ theme: next });
    });

    el.btnPinWindow.addEventListener('click', async () => {
      const next = !state.config.alwaysOnTop;
      state.config.alwaysOnTop = next;
      el.btnPinWindow.classList.toggle('active', next);
      await bridge.setAlwaysOnTop(next);
      showToast(next ? '已开启窗口始终置顶' : '已取消窗口置顶');
    });

    // Electron Window Controls
    el.btnWinMinimize.addEventListener('click', () => bridge.minimizeWindow());
    el.btnWinMaximize.addEventListener('click', () => bridge.toggleMaximizeWindow());
    el.btnWinClose.addEventListener('click', () => bridge.closeWindow());

    // History Drawer
    el.btnToggleHistory.addEventListener('click', () => {
      el.historyDrawerBackdrop.hidden = false;
      renderHistoryDrawer();
    });
    el.btnCloseHistory.addEventListener('click', () => {
      el.historyDrawerBackdrop.hidden = true;
    });
    el.historyDrawerBackdrop.addEventListener('click', (e) => {
      if (e.target === el.historyDrawerBackdrop) {
        el.historyDrawerBackdrop.hidden = true;
      }
    });
    el.btnFilterAllHistory.addEventListener('click', () => {
      state.historyStarredOnly = false;
      renderHistoryDrawer();
    });
    el.btnFilterStarredHistory.addEventListener('click', () => {
      state.historyStarredOnly = true;
      renderHistoryDrawer();
    });
    el.btnClearHistory.addEventListener('click', async () => {
      const res = await bridge.clearHistory(true);
      if (res && res.ok) {
        state.config.history = res.data;
        updateHistoryBadge();
        renderHistoryDrawer();
        showToast('已清空普通历史记录（保留收藏）');
      }
    });

    // Settings Modal
    el.btnCloseSettings.addEventListener('click', () => closeSettingsModal());
    el.btnCancelSettings.addEventListener('click', () => closeSettingsModal());
    el.settingsModalBackdrop.addEventListener('click', (e) => {
      if (e.target === el.settingsModalBackdrop) closeSettingsModal();
    });
    el.inputApiKey.addEventListener('input', () => updateModalPlanBadge());
    el.inputCustomEndpoint.addEventListener('input', () => updateModalPlanBadge());
    el.btnToggleKeyVisibility.addEventListener('click', () => {
      const isSecret = el.inputApiKey.type === 'password';
      el.inputApiKey.type = isSecret ? 'text' : 'password';
      el.btnToggleKeyVisibility.textContent = isSecret ? '隐藏' : '显示';
    });
    el.btnTestApiKey.addEventListener('click', () => testApiKeyInModal());
    el.btnSaveSettings.addEventListener('click', () => saveSettingsFromModal());

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key === 'Enter') {
        e.preventDefault();
        performTranslation();
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'c') {
        const sel = window.getSelection();
        if (!sel || !sel.toString()) {
          e.preventDefault();
          el.btnCopyTarget.click();
        }
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        swapLanguagesAndText();
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLayoutMode();
        return;
      }

      if (mod && e.key === ',') {
        e.preventDefault();
        openSettingsModal(true);
        return;
      }

      if (mod && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        el.historyDrawerBackdrop.hidden = !el.historyDrawerBackdrop.hidden;
        if (!el.historyDrawerBackdrop.hidden) renderHistoryDrawer();
        return;
      }

      if (e.key === 'Escape') {
        if (!el.settingsModalBackdrop.hidden) {
          closeSettingsModal();
        } else if (!el.historyDrawerBackdrop.hidden) {
          el.historyDrawerBackdrop.hidden = true;
        } else if (!el.langPopover.hidden) {
          closeLangPopover();
        } else if (document.activeElement === el.sourceInput && el.sourceInput.value) {
          el.btnClearSource.click();
        }
      }
    });

    // Main Process Push Events (Electron Global Shortcuts & Tray)
    bridge.onShortcutTranslate((clipText) => {
      if (clipText && clipText.trim()) {
        el.sourceInput.value = state.config.cleanPdfNewlinesOnPaste
          ? cleanBrokenLines(clipText)
          : clipText;
        onSourceTextChanged(false);
        performTranslation();
      } else {
        el.sourceInput.focus();
      }
    });

    bridge.onOpenSettings(() => {
      openSettingsModal(true);
    });

    bridge.onWindowStateChange((winState) => {
      if (winState && typeof winState.alwaysOnTop === 'boolean') {
        state.config.alwaysOnTop = winState.alwaysOnTop;
        el.btnPinWindow.classList.toggle('active', winState.alwaysOnTop);
      }
    });
  }

  async function init() {
    if (isElectron) {
      el.appShell.classList.add('is-electron');
      el.btnPinWindow.hidden = false;
      el.desktopSettingsSection.hidden = false;
    } else {
      el.desktopSettingsSection.hidden = true;
    }

    bindEvents();

    try {
      const res = await bridge.getConfig();
      if (res && res.ok && res.data) {
        state.config = { ...state.config, ...res.data };
      }
    } catch (_) {
      // Fallback to defaults
    }

    state.effectiveTargetLang = state.config.targetLang || 'ZH-HANS';
    applyTheme(state.config.theme);
    applyLayout(state.config.layoutMode);
    el.btnPinWindow.classList.toggle('active', Boolean(state.config.alwaysOnTop));
    updateApiStatusPill();
    updateHistoryBadge();
    renderLanguageBar();
    el.sourceInput.focus();

    if (state.config.apiKey) {
      refreshQuotaSilently();
      refreshSupportedLanguages();
    }
  }

  init();
})();
