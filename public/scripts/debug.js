const STORAGE_KEY = 'uca_debug_mode_v1';

function isDebugUiAllowed() {
  const body = document.body;
  if (!body) return false;
  // Default: only show the debug UI on the dashboard (where layout tuning happens).
  // Opt-in elsewhere via `?debug=1`.
  try {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('debug') === '1') return true;
  } catch {
    // ignore
  }
  return body.classList.contains('page-dashboard');
}

function readStoredEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function storeEnabled(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

function setButtonState(btn, enabled) {
  if (!btn) return;
  btn.classList.toggle('is-on', enabled);
  btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  btn.textContent = 'Debug';
  btn.title = enabled ? 'Debug mode is ON' : 'Debug mode is OFF';
}

function ensureDebugLabels() {
  const set = (selector, label, kind) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (!el || !(el instanceof Element)) return;
      if (!el.dataset.debugLabel) el.dataset.debugLabel = label;
      if (kind && !el.dataset.debugKind) el.dataset.debugKind = kind;
    });
  };

  set('.topbar', 'topbar', 'shell');
  set('.page-headline', 'headline', 'shell');
  set('.viewport', 'viewport', 'shell');
  set('.workspace', 'workspace', 'shell');
  set('.status-bar', 'statusbar', 'shell');

  set('.dash-layer-primary', 'layer: primary', 'layout');
  set('.dash-layer-diagnostics', 'layer: diagnostics', 'layout');
  set('.dash-layer-actions', 'layer: actions', 'layout');

  set('.dash-narrative', 'narrative', 'layout');
  set('.dash-sidebar', 'sidebar', 'layout');

  document.querySelectorAll('.surface.panel').forEach((panelEl) => {
    if (!panelEl || !(panelEl instanceof Element)) return;
    if (panelEl.dataset.debugLabel) return;

    const title = panelEl.querySelector('.panel-title')?.textContent?.trim();
    const aria = panelEl.getAttribute('aria-label')?.trim();
    const label = aria || title || 'panel';
    panelEl.dataset.debugLabel = `panel: ${label}`;
    panelEl.dataset.debugKind = panelEl.dataset.debugKind || 'panel';
  });

  document.querySelectorAll('.analytics-chart-container').forEach((el) => {
    if (!el || !(el instanceof Element)) return;
    if (!el.dataset.debugLabel) el.dataset.debugLabel = 'chart container';
    el.dataset.debugKind = el.dataset.debugKind || 'chart';
  });

  document.querySelectorAll('.analytics-chart').forEach((el) => {
    if (!el || !(el instanceof Element)) return;
    if (!el.dataset.debugLabel) el.dataset.debugLabel = 'chart';
    el.dataset.debugKind = el.dataset.debugKind || 'chart';
  });
}

function setDebugEnabled(enabled) {
  document.body.classList.toggle('debug-mode', enabled);
  document.body.dataset.debugMode = enabled ? '1' : '0';
  if (enabled) ensureDebugLabels();
}

function getRect(el) {
  const r = el.getBoundingClientRect();
  return {
    x: Math.round(r.x),
    y: Math.round(r.y),
    top: Math.round(r.top),
    left: Math.round(r.left),
    right: Math.round(r.right),
    bottom: Math.round(r.bottom),
    width: Math.round(r.width),
    height: Math.round(r.height)
  };
}

function stableSelector(el) {
  if (!(el instanceof Element)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const label = el.dataset.debugLabel;
  if (label) return `[data-debug-label="${label.replace(/\"/g, '\\"')}"]`;
  const cls = Array.from(el.classList || []).filter(Boolean);
  if (cls.length) return `.${cls.map((c) => CSS.escape(c)).join('.')}`;
  return el.tagName.toLowerCase();
}

async function writeClipboard(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function copyDebugPositions() {
  ensureDebugLabels();

  const body = document.body;
  const cs = body ? window.getComputedStyle(body) : null;
  const readVar = (name) => {
    try {
      return cs ? (cs.getPropertyValue(name) || '').trim() || null : null;
    } catch {
      return null;
    }
  };

  const workspaceEl = document.querySelector('.dashboard-workspace');
  const analyticsEl = document.querySelector('.dashboard-analytics');

  const items = Array.from(document.querySelectorAll('[data-debug-label]'))
    .filter((el) => el instanceof Element)
    .map((el) => {
      const label = el.dataset.debugLabel || '';
      const kind = el.dataset.debugKind || '';
      return {
        label,
        kind,
        selector: stableSelector(el),
        id: el.id || null,
        className: el.className || null,
        rect: getRect(el)
      };
    });

  const payload = {
    ts: new Date().toISOString(),
    page: window.location.pathname,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio || 1
    },
    dash: {
      tier: body?.dataset?.dashTier || null
    },
    cssVars: {
      '--gutter': readVar('--gutter'),
      '--panel-gap': readVar('--panel-gap'),
      '--dash-primary-row': readVar('--dash-primary-row'),
      '--dash-diag-row': readVar('--dash-diag-row'),
      '--dash-actions-h': readVar('--dash-actions-h'),
      '--dash-chart-pad': readVar('--dash-chart-pad'),
      '--topbar-h': readVar('--topbar-h'),
      '--statusbar-h': readVar('--statusbar-h')
    },
    clients: {
      workspace: workspaceEl
        ? { width: workspaceEl.clientWidth, height: workspaceEl.clientHeight }
        : null,
      analytics: analyticsEl
        ? { width: analyticsEl.clientWidth, height: analyticsEl.clientHeight }
        : null
    },
    items
  };

  const ok = await writeClipboard(JSON.stringify(payload, null, 2));
  return ok;
}

function ensureControls() {
  if (!isDebugUiAllowed()) return;
  if (document.querySelector('[data-debug-control="toggle"]')) return;

  const actions = document.querySelector('.top-actions');
  if (!actions) return;

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn debug-toggle';
  toggleBtn.dataset.debugControl = 'toggle';
  toggleBtn.setAttribute('aria-pressed', 'false');
  toggleBtn.title = 'Toggle debug outlines';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn debug-copy';
  copyBtn.dataset.debugControl = 'copy';
  copyBtn.textContent = 'Copy layout';
  copyBtn.title = 'Copy debug element bounds to clipboard (JSON)';

  const enabled = readStoredEnabled();
  setButtonState(toggleBtn, enabled);

  toggleBtn.addEventListener('click', () => {
    const next = !document.body.classList.contains('debug-mode');
    storeEnabled(next);
    setDebugEnabled(next);
    setButtonState(toggleBtn, next);
  });

  copyBtn.addEventListener('click', async () => {
    const prev = copyBtn.textContent;
    copyBtn.disabled = true;
    copyBtn.textContent = 'Copying…';

    const ok = await copyDebugPositions();
    copyBtn.textContent = ok ? 'Copied' : 'Copy failed';

    window.setTimeout(() => {
      copyBtn.textContent = prev;
      copyBtn.disabled = false;
    }, 900);
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(copyBtn);
}

function init() {
  const allowed = isDebugUiAllowed();
  if (allowed) ensureControls();
  // Never force-debug non-dashboard pages unless explicitly opted-in.
  setDebugEnabled(allowed ? readStoredEnabled() : false);

  // If the page changes DOM after load, keep labels fresh.
  const mo = new MutationObserver(() => {
    if (!document.body.classList.contains('debug-mode')) return;
    ensureDebugLabels();
  });
  mo.observe(document.documentElement, { subtree: true, childList: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
