const STORAGE_KEY = 'uca_debug_mode_v1';
const CHART_SELECTOR_CANDIDATES = [
  '.analytics-chart',
  '.analytics-chart-container',
  '.analytics-donut-chart',
  '.analytics-bar-chart',
  '.analytics-line-chart',
  '.analytics-progress-chart',
  '.analytics-funnel-chart',
  '.dash-mini-funnel',
  '[data-debug-kind="chart"]',
  '[aria-label*="chart" i]',
  '[aria-label*="timeline" i]',
  '[id*="chart"]'
].join(', ');
const AUTO_LABEL_SKIP_TAGS = new Set([
  'script',
  'style',
  'meta',
  'link',
  'title',
  'noscript',
  'template',
  'defs',
  'mask',
  'clippath',
  'stop',
  'path',
  'circle',
  'line',
  'polyline',
  'polygon'
]);
const AUTO_LABEL_TAGS = new Set([
  'header',
  'nav',
  'main',
  'section',
  'article',
  'aside',
  'footer',
  'form',
  'fieldset',
  'legend',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'td',
  'th',
  'ul',
  'ol',
  'li',
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'details',
  'summary',
  'svg',
  'canvas'
]);
const INTERACTIVE_TAGS = new Set([
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'summary'
]);
const AUTO_LABEL_CLASS_RE =
  /(topbar|status|workspace|viewport|panel|card|surface|shell|layout|section|module|container|grid|list|item|row|col|table|chart|funnel|kpi|legend|tabs?|tab|form|field|input|button|btn|menu|nav|header|footer|content)/i;
let labelRefreshRaf = 0;

function isDebugUiAllowed() {
  const body = document.body;
  if (!body) return false;
  try {
    const qs = new URLSearchParams(window.location.search);
    const flag = (qs.get('debug') || '').trim().toLowerCase();
    if (flag === '1' || flag === 'true' || flag === 'on') return true;
    if (flag === '0' || flag === 'false' || flag === 'off') return false;
  } catch {
    // ignore
  }
  // Default to all app-shell pages so debug/copy layout is available site-wide.
  return body.classList.contains('app-shell');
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

function inferAriaLabel(el, fallback = null) {
  try {
    if (!(el instanceof Element)) return fallback;
    const direct = el.getAttribute('aria-label')?.trim();
    if (direct) return direct;
    const closest = el.closest('[aria-label]')?.getAttribute('aria-label')?.trim();
    if (closest) return closest;
    return fallback;
  } catch {
    return fallback;
  }
}

function firstElement(selectors) {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) return el;
  }
  return null;
}

function buildLabelCounts() {
  const counts = new Map();
  document.querySelectorAll('[data-debug-label]').forEach((el) => {
    if (!(el instanceof Element)) return;
    const label = (el.dataset.debugLabel || '').trim();
    if (!label) return;
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  return counts;
}

function nextUniqueLabel(baseLabel, counts) {
  const base = String(baseLabel || 'component').trim() || 'component';
  const current = counts.get(base) || 0;
  if (!current) {
    counts.set(base, 1);
    return base;
  }

  let n = current + 1;
  let candidate = `${base} [${n}]`;
  while (counts.has(candidate)) {
    n += 1;
    candidate = `${base} [${n}]`;
  }
  counts.set(base, n);
  counts.set(candidate, 1);
  return candidate;
}

function firstMeaningfulClassToken(el) {
  if (!(el instanceof Element)) return null;
  const skip = /^(surface|panel|btn|active|hidden|open|selected|expanded|collapsed|is-|js-)/i;
  for (const token of Array.from(el.classList || [])) {
    if (!token) continue;
    if (skip.test(token)) continue;
    return token;
  }
  return null;
}

function inferDebugKindFromElement(el) {
  if (!(el instanceof Element)) return 'layout';

  const tag = el.tagName.toLowerCase();
  const aria = (inferAriaLabel(el, '') || '').toLowerCase();
  const cls = (safeClassName(el) || '').toLowerCase();
  const id = (el.id || '').toLowerCase();
  const role = (el.getAttribute('role') || '').toLowerCase();

  if (
    tag === 'table' ||
    tag === 'thead' ||
    tag === 'tbody' ||
    tag === 'tfoot' ||
    tag === 'tr' ||
    tag === 'td' ||
    tag === 'th' ||
    cls.includes('table')
  ) {
    return 'table';
  }

  if (
    tag === 'svg' ||
    tag === 'canvas' ||
    id.includes('chart') ||
    cls.includes('chart') ||
    cls.includes('funnel') ||
    aria.includes('chart') ||
    aria.includes('timeline') ||
    role === 'graphics-document'
  ) {
    return 'chart';
  }

  if (
    tag === 'header' ||
    tag === 'footer' ||
    tag === 'main' ||
    tag === 'nav' ||
    cls.includes('topbar') ||
    cls.includes('status-bar') ||
    cls.includes('workspace') ||
    cls.includes('viewport')
  ) {
    return 'shell';
  }

  if (
    tag === 'section' ||
    tag === 'article' ||
    tag === 'aside' ||
    cls.includes('panel') ||
    cls.includes('card')
  ) {
    return 'panel';
  }

  if (
    tag === 'button' ||
    tag === 'a' ||
    tag === 'input' ||
    tag === 'select' ||
    tag === 'textarea' ||
    tag === 'label' ||
    tag === 'summary' ||
    !!role
  ) {
    return 'component';
  }

  return 'layout';
}

function deriveDebugBaseLabel(el, kind) {
  if (!(el instanceof Element)) return 'component';

  const heading = el
    .querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6')
    ?.textContent?.replace(/\s+/g, ' ')
    ?.trim();
  const aria = inferAriaLabel(el);
  const title = el.getAttribute('title')?.trim();
  const name = el.getAttribute('name')?.trim();
  const idPart = el.id ? `#${el.id}` : null;
  const classPart = firstMeaningfulClassToken(el);
  const text = textSnippet(el, 48);
  const descriptor = aria || heading || title || name || idPart || classPart || text || el.tagName.toLowerCase();

  if (kind === 'table') return `table: ${descriptor}`;
  if (kind === 'chart') return `chart: ${descriptor}`;
  if (kind === 'panel') return `panel: ${descriptor}`;
  if (kind === 'shell') return `shell: ${descriptor}`;
  if (kind === 'component') return `component: ${descriptor}`;
  return `layout: ${descriptor}`;
}

function shouldAutoLabel(el) {
  if (!(el instanceof Element)) return false;
  if (el.dataset.debugLabel) return false;
  if (el.closest('[data-debug-control], .chart-tooltip, .chart-detail-content, .chart-drilldown')) return false;

  const tag = el.tagName.toLowerCase();
  if (AUTO_LABEL_SKIP_TAGS.has(tag)) return false;
  if (el.hidden) return false;

  const cls = safeClassName(el) || '';
  const style = window.getComputedStyle(el);
  const display = (style?.display || '').toLowerCase();
  const visibility = (style?.visibility || '').toLowerCase();
  if (display === 'none' || visibility === 'hidden') return false;
  if (display === 'contents') return false;

  const rect = getRect(el);
  if (!rect.width && !rect.height) return false;

  const interactive =
    INTERACTIVE_TAGS.has(tag) ||
    el.hasAttribute('role') ||
    el.tabIndex >= 0 ||
    el.hasAttribute('aria-label');

  // Skip purely inline non-interactive leaf nodes; they generate noisy labels and can cause visual jitter.
  if (display.startsWith('inline') && !interactive && !AUTO_LABEL_CLASS_RE.test(cls) && !el.id) {
    return false;
  }

  if (AUTO_LABEL_TAGS.has(tag)) return true;
  if (el.hasAttribute('role')) return true;
  if (el.hasAttribute('aria-label')) return true;
  if (el.hasAttribute('name')) return true;
  if (el.hasAttribute('data-testid')) return true;
  if (el.id) return true;

  return AUTO_LABEL_CLASS_RE.test(cls);
}

function autoLabelComponents(labelCounts) {
  const root = document.body;
  if (!root) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node instanceof Element && shouldAutoLabel(node)) {
      const kind = inferDebugKindFromElement(node);
      const baseLabel = deriveDebugBaseLabel(node, kind);
      node.dataset.debugLabel = nextUniqueLabel(baseLabel, labelCounts);
      node.dataset.debugKind = node.dataset.debugKind || kind;
    }
    node = walker.nextNode();
  }
}

function ensureDebugLabels() {
  const labelCounts = buildLabelCounts();

  const set = (selector, label, kind) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (!el || !(el instanceof Element)) return;
      if (!el.dataset.debugLabel) el.dataset.debugLabel = nextUniqueLabel(label, labelCounts);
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
    const aria = inferAriaLabel(panelEl);
    const label = aria || title || 'panel';
    panelEl.dataset.debugLabel = nextUniqueLabel(`panel: ${label}`, labelCounts);
    panelEl.dataset.debugKind = panelEl.dataset.debugKind || 'panel';
  });

  document.querySelectorAll(CHART_SELECTOR_CANDIDATES).forEach((el) => {
    if (!el || !(el instanceof Element)) return;
    const aria = inferAriaLabel(el);
    if (!el.dataset.debugLabel) {
      if (aria) el.dataset.debugLabel = nextUniqueLabel(`chart: ${aria}`, labelCounts);
      else if (el.id) el.dataset.debugLabel = nextUniqueLabel(`chart: ${el.id}`, labelCounts);
      else el.dataset.debugLabel = nextUniqueLabel('chart', labelCounts);
    }
    el.dataset.debugKind = el.dataset.debugKind || 'chart';
  });

  // Tables: label by aria-label when available so selectors are stable in dumps.
  document.querySelectorAll('table').forEach((tableEl) => {
    if (!tableEl || !(tableEl instanceof Element)) return;
    if (tableEl.dataset.debugLabel) return;
    const label = inferAriaLabel(tableEl, 'table');
    tableEl.dataset.debugLabel = nextUniqueLabel(`table: ${label}`, labelCounts);
    tableEl.dataset.debugKind = tableEl.dataset.debugKind || 'table';
  });

  autoLabelComponents(labelCounts);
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

function safeClassName(el) {
  try {
    if (!(el instanceof Element)) return null;
    // SVG elements can have `className` as an object (SVGAnimatedString).
    const raw = el.getAttribute('class');
    if (typeof raw === 'string') return raw || null;
    if (typeof el.className === 'string') return el.className || null;
    return null;
  } catch {
    return null;
  }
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

function textSnippet(el, maxLen = 80) {
  try {
    const raw = (el?.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return null;
    if (raw.length <= maxLen) return raw;
    return `${raw.slice(0, Math.max(0, maxLen - 1))}…`;
  } catch {
    return null;
  }
}

function collectElementNodes(rootEl, options = {}) {
  const {
    maxNodes = 500,
    includeZeroSize = false,
    filter = null
  } = options;

  const nodes = [];
  let truncated = false;

  if (!(rootEl instanceof Element)) {
    return { nodes, truncated };
  }

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT);

  // Include root itself first.
  const pushNode = (el) => {
    if (!(el instanceof Element)) return;
    if (filter && !filter(el)) return;

    const rect = getRect(el);
    if (!includeZeroSize && (!rect.width || !rect.height)) return;

    nodes.push({
      tag: el.tagName.toLowerCase(),
      selector: stableSelector(el),
      id: el.id || null,
      className: safeClassName(el),
      text: textSnippet(el),
      rect
    });
  };

  pushNode(rootEl);

  while (nodes.length < maxNodes) {
    const next = walker.nextNode();
    if (!next) break;
    pushNode(next);
  }

  if (walker.nextNode()) truncated = true;
  return { nodes, truncated };
}

function chartHostFor(chartEl) {
  if (!(chartEl instanceof Element)) return chartEl;
  return (
    chartEl.closest(
      '.dash-perf-chartwrap, .dash-match-chart, .analytics-chart-container, .dash-mini-funnel, .analytics-donut-chart, .analytics-bar-chart, .analytics-line-chart, .analytics-progress-chart, .analytics-funnel-chart, [data-debug-kind="chart"]'
    ) ||
    chartEl.parentElement ||
    chartEl
  );
}

function collectChartElements(maxCharts) {
  const seen = new Set();
  const chartEls = [];
  const tooltipContainerSelector = '.chart-tooltip, .chart-detail-content, .chart-drilldown';

  document.querySelectorAll(CHART_SELECTOR_CANDIDATES).forEach((el) => {
    if (!(el instanceof Element)) return;
    if (seen.has(el)) return;
    if (el.closest(tooltipContainerSelector)) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const aria = (inferAriaLabel(el, '') || '').toLowerCase();
    const id = (el.id || '').toLowerCase();
    const cls = (safeClassName(el) || '').toLowerCase();
    const isChartLike =
      el.dataset.debugKind === 'chart' ||
      id.includes('chart') ||
      cls.includes('chart') ||
      aria.includes('chart') ||
      aria.includes('timeline');

    if (!isChartLike) return;

    seen.add(el);
    chartEls.push(el);
  });

  return chartEls.slice(0, maxCharts);
}

function collectChartsExpanded(limits) {
  const maxCharts = limits?.maxCharts ?? 12;
  const maxNodesPerChart = limits?.maxNodesPerChart ?? 700;

  const charts = [];
  const chartEls = collectChartElements(maxCharts);
  const seenHosts = new Set();

  const svgTags = new Set([
    'svg',
    'g',
    'path',
    'rect',
    'circle',
    'line',
    'polyline',
    'polygon',
    'text',
    'foreignobject'
  ]);

  for (const chartEl of chartEls) {
    const hostEl = chartHostFor(chartEl);
    if (seenHosts.has(hostEl)) continue;
    seenHosts.add(hostEl);
    const { nodes, truncated } = collectElementNodes(hostEl, {
      maxNodes: maxNodesPerChart,
      includeZeroSize: false,
      filter: (el) => {
        const tag = el.tagName.toLowerCase();
        if (svgTags.has(tag)) return true;
        // Include legend + table-ish/label elements around charts.
        if (el.matches('.chart-legend, .chart-legend *')) return true;
        if (el.matches('.dash-perf-legend, .dash-perf-legend *')) return true;
        if (el.matches('.dash-kpi, .dash-kpi *')) return true;
        if (el.matches('.dash-mini-funnel, .dash-mini-funnel *')) return true;
        // Keep the chart containers themselves.
        if (el.dataset?.debugKind === 'chart') return true;
        const cls = (safeClassName(el) || '').toLowerCase();
        if (cls.includes('chart')) return true;
        // Keep a small amount of structural context.
        if (el === hostEl) return true;
        return false;
      }
    });

    charts.push({
      label: chartEl.dataset.debugLabel || 'chart',
      selector: stableSelector(chartEl),
      hostSelector: stableSelector(hostEl),
      rect: getRect(chartEl),
      hostRect: getRect(hostEl),
      truncated,
      nodes
    });
  }

  return charts;
}

function collectTablesExpanded(limits) {
  const maxTables = limits?.maxTables ?? 20;
  const maxRowsPerTable = limits?.maxRowsPerTable ?? 50;
  const maxCellsPerRow = limits?.maxCellsPerRow ?? 12;

  const tables = [];
  const tableEls = Array.from(document.querySelectorAll('table'))
    .filter((el) => el instanceof HTMLTableElement)
    .slice(0, maxTables);

  for (const tableEl of tableEls) {
    const label = inferAriaLabel(tableEl) || tableEl.dataset.debugLabel || 'table';

    const rows = [];
    const allRows = Array.from(tableEl.querySelectorAll('tr'));
    const rowCount = allRows.length;
    const takeRows = allRows.slice(0, maxRowsPerTable);
    let truncated = rowCount > takeRows.length;

    for (const tr of takeRows) {
      const cells = Array.from(tr.children)
        .filter((c) => c instanceof HTMLElement)
        .slice(0, maxCellsPerRow)
        .map((cell) => ({
          tag: cell.tagName.toLowerCase(),
          selector: stableSelector(cell),
          text: textSnippet(cell, 120),
          rect: getRect(cell)
        }));
      if (tr.children.length > cells.length) truncated = true;

      rows.push({
        selector: stableSelector(tr),
        rect: getRect(tr),
        cells
      });
    }

    tables.push({
      label,
      selector: stableSelector(tableEl),
      id: tableEl.id || null,
      className: safeClassName(tableEl),
      rect: getRect(tableEl),
      rowCount,
      truncated,
      limits: { maxRowsPerTable, maxCellsPerRow },
      rows
    });
  }

  return tables;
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

  const workspaceEl = firstElement(['.workspace', '.dashboard-workspace', '.viewport']);
  const analyticsEl = firstElement([
    '.dashboard-analytics',
    '.dashboard-viewport',
    '.workspace > .surface.panel',
    '.workspace > .panel',
    '.workspace'
  ]);
  const viewportEl = firstElement(['.viewport', 'main']);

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

  const limits = {
    maxCharts: 12,
    maxNodesPerChart: 700,
    maxTables: 20,
    maxRowsPerTable: 50,
    maxCellsPerRow: 12
  };

  const chartsExpanded = collectChartsExpanded(limits);
  const tablesExpanded = collectTablesExpanded(limits);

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
        : null,
      viewport: viewportEl
        ? { width: viewportEl.clientWidth, height: viewportEl.clientHeight }
        : null
    },
    limits,
    chartsExpanded,
    tablesExpanded,
    items
  };

  const ok = await writeClipboard(JSON.stringify(payload, null, 2));
  return ok;
}

function ensureControls() {
  if (!isDebugUiAllowed()) return;
  if (document.querySelector('[data-debug-control="toggle"]')) return;

  let actions = document.querySelector('.top-actions');
  if (!actions) {
    actions = document.querySelector('[data-debug-control="dock"]');
  }
  if (!actions) {
    actions = document.createElement('div');
    actions.dataset.debugControl = 'dock';
    actions.style.position = 'fixed';
    actions.style.top = '8px';
    actions.style.right = '8px';
    actions.style.display = 'flex';
    actions.style.gap = '8px';
    actions.style.zIndex = '30000';
    document.body.appendChild(actions);
  }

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

function scheduleDebugLabelRefresh() {
  if (labelRefreshRaf) return;
  labelRefreshRaf = window.requestAnimationFrame(() => {
    labelRefreshRaf = 0;
    if (!document.body.classList.contains('debug-mode')) return;
    ensureDebugLabels();
  });
}

function init() {
  const allowed = isDebugUiAllowed();
  if (allowed) ensureControls();
  setDebugEnabled(allowed ? readStoredEnabled() : false);

  // If the page changes DOM after load, keep labels fresh.
  const mo = new MutationObserver(() => {
    if (!document.body.classList.contains('debug-mode')) return;
    scheduleDebugLabelRefresh();
  });
  mo.observe(document.documentElement, { subtree: true, childList: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
