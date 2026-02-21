import {
  activateNav,
  ageInDays,
  bindGlobalRefresh,
  createApplicationFromDraft,
  createApplicationFromJob,
  daysUntil,
  emptyState,
  fetchJson,
  formatDate,
  formatDuration,
  getAutomationCounts,
  getAutomationProfileLabel,
  getAutomationStatusClass,
  getAutomationStatusLabel,
  initPremiumNavbar,
  markJobAsViewed,
  renderInsightList,
  startAutoRefresh,
  triggerAutomation
} from './shared.js';

const refs = {
  status: document.querySelector('#dashboard-status'),
  summaryStats: document.querySelector('#summary-stats'),
  nextStepsBtn: document.querySelector('#next-steps-btn'),
  nextStepsDropdown: document.querySelector('#next-steps-dropdown'),
  nextStepsList: document.querySelector('#next-steps-list'),
  runsBtn: document.querySelector('#runs-btn'),
  runsDropdown: document.querySelector('#runs-dropdown'),
  runsList: document.querySelector('#runs-list'),
  alertsList: document.querySelector('#alerts-list'),
  alertsDropdown: document.querySelector('#alerts-dropdown'),
  // Analytics - Pipeline
  analyticsPipeline: document.querySelector('#analytics-pipeline'),
  pipelineMetric: document.querySelector('#pipeline-metric'),
  pipelineLegend: document.querySelector('#pipeline-legend'),
  pipelineKpi: document.querySelector('#pipeline-kpi'),
  pipelineInsight: document.querySelector('#pipeline-insight'),
  // Analytics - Automation Health
  analyticsAutomation: document.querySelector('#analytics-automation'),
  healthMetric: document.querySelector('#health-metric'),
  automationLegend: document.querySelector('#automation-legend'),
  healthKpi: document.querySelector('#health-kpi'),
  healthInsight: document.querySelector('#health-insight'),
  // Analytics - Profile Readiness
  analyticsProfile: document.querySelector('#analytics-profile'),
  profileMetric: document.querySelector('#profile-metric'),
  profileLegend: document.querySelector('#profile-legend'),
  profileKpi: document.querySelector('#profile-kpi'),
  profileInsight: document.querySelector('#profile-insight'),
  // Analytics - Job Sources
  analyticsSources: document.querySelector('#analytics-sources'),
  sourcesLegend: document.querySelector('#sources-legend'),
  sourcesKpi: document.querySelector('#sources-kpi'),
  sourcesInsight: document.querySelector('#sources-insight'),
  // Analytics - Timeline
  analyticsTimeline: document.querySelector('#analytics-timeline'),
  timelineLegend: document.querySelector('#timeline-legend'),
  timelineKpi: document.querySelector('#timeline-kpi'),
  timelineInsight: document.querySelector('#timeline-insight'),
  // Analytics - Responses
  analyticsResponses: document.querySelector('#analytics-responses'),
  responsesLegend: document.querySelector('#responses-legend'),
  responsesKpi: document.querySelector('#responses-kpi'),
  responsesInsight: document.querySelector('#responses-insight'),
  // Automation Status
  automationStatus: document.querySelector('#automation-status'),
  automationProgress: document.querySelector('#dashboard-automation-progress'),
  automationHistory: document.querySelector('#automation-history'),
  // Detail Panel
  detailPanel: document.querySelector('#chart-detail-panel'),
  detailTitle: document.querySelector('#detail-title'),
  detailBody: document.querySelector('#detail-body'),
  detailCloseBtn: document.querySelector('#detail-close-btn')
};

activateNav('dashboard');

let chartTooltipEl = null;
let chartTooltipConnectorEl = null;
let chartTooltipHideTimer = null;

let sourceDrilldownEl = null;
let sourceDrilldownOpen = false;
let sourceDrilldownLensCleanup = null;

const SVG_NS = 'http://www.w3.org/2000/svg';
let donutUidCounter = 0;

function svgEl(tag) {
  return document.createElementNS(SVG_NS, tag);
}

function nextDonutUid(prefix = 'donut') {
  donutUidCounter += 1;
  return `${prefix}-${donutUidCounter}`;
}

function normalizeHexColor(hex) {
  const v = String(hex || '').trim();
  if (!v.startsWith('#')) return null;
  if (v.length === 4) {
    const r = v[1];
    const g = v[2];
    const b = v[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (v.length === 7) return v;
  return null;
}

function blendHex(hex, targetHex, t) {
  const a = normalizeHexColor(hex);
  const b = normalizeHexColor(targetHex);
  const tt = clamp(Number(t) || 0, 0, 1);
  if (!a || !b) return hex;
  const ar = parseInt(a.slice(1, 3), 16);
  const ag = parseInt(a.slice(3, 5), 16);
  const ab = parseInt(a.slice(5, 7), 16);
  const br = parseInt(b.slice(1, 3), 16);
  const bg = parseInt(b.slice(3, 5), 16);
  const bb = parseInt(b.slice(5, 7), 16);
  const rr = Math.round(ar + (br - ar) * tt);
  const rg = Math.round(ag + (bg - ag) * tt);
  const rb = Math.round(ab + (bb - ab) * tt);
  return `#${rr.toString(16).padStart(2, '0')}${rg.toString(16).padStart(2, '0')}${rb.toString(16).padStart(2, '0')}`;
}

function rgbStringToHex(value) {
  const raw = String(value || '').trim();
  const m = raw.match(/^rgba?\(([^)]+)\)$/i);
  if (!m) return null;
  const parts = m[1]
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 3) return null;

  const toByte = (s) => {
    if (s.endsWith('%')) {
      const pct = Number.parseFloat(s.slice(0, -1));
      if (!Number.isFinite(pct)) return null;
      return clamp(Math.round((pct / 100) * 255), 0, 255);
    }
    const n = Number.parseFloat(s);
    if (!Number.isFinite(n)) return null;
    return clamp(Math.round(n), 0, 255);
  };

  const r = toByte(parts[0]);
  const g = toByte(parts[1]);
  const b = toByte(parts[2]);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function resolveCssColorToHex(value, fallbackHex = '#64748b') {
  const v = String(value || '').trim();
  const asHex = normalizeHexColor(v);
  if (asHex) return asHex;

  const asRgb = rgbStringToHex(v);
  if (asRgb) return asRgb;

  const varMatch = v.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([^\)]+)\s*)?\)$/);
  if (varMatch) {
    const name = varMatch[1];
    const fallback = varMatch[2] ? String(varMatch[2]).trim() : '';
    const root = document.documentElement;
    const computed = getComputedStyle(root).getPropertyValue(name).trim();
    if (computed) return resolveCssColorToHex(computed, fallbackHex);
    if (fallback) return resolveCssColorToHex(fallback, fallbackHex);
  }

  // Last resort: ask the browser to compute the color.
  try {
    const probe = document.createElement('span');
    probe.style.color = v;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    const hex = rgbStringToHex(computed);
    if (hex) return hex;
  } catch {
    // ignore
  }

  return normalizeHexColor(fallbackHex) || '#64748b';
}

function addDonutRealismDefs(svg, { uid, width, height, cx, cy, outerR, innerR, seed = 3 }) {
  const defs = svgEl('defs');

  const ringMask = svgEl('mask');
  ringMask.setAttribute('id', `${uid}-ring-mask`);
  const maskRect = svgEl('rect');
  maskRect.setAttribute('x', '0');
  maskRect.setAttribute('y', '0');
  maskRect.setAttribute('width', String(width));
  maskRect.setAttribute('height', String(height));
  maskRect.setAttribute('fill', 'black');
  ringMask.appendChild(maskRect);
  const maskOuter = svgEl('circle');
  maskOuter.setAttribute('cx', String(cx));
  maskOuter.setAttribute('cy', String(cy));
  maskOuter.setAttribute('r', String(outerR));
  maskOuter.setAttribute('fill', 'white');
  ringMask.appendChild(maskOuter);
  const maskInner = svgEl('circle');
  maskInner.setAttribute('cx', String(cx));
  maskInner.setAttribute('cy', String(cy));
  maskInner.setAttribute('r', String(innerR));
  maskInner.setAttribute('fill', 'black');
  ringMask.appendChild(maskInner);
  defs.appendChild(ringMask);

  const softShadow = svgEl('filter');
  softShadow.setAttribute('id', `${uid}-soft-shadow`);
  softShadow.setAttribute('x', '-30%');
  softShadow.setAttribute('y', '-30%');
  softShadow.setAttribute('width', '160%');
  softShadow.setAttribute('height', '160%');
  const ds1 = svgEl('feDropShadow');
  ds1.setAttribute('dx', '0');
  ds1.setAttribute('dy', '2');
  ds1.setAttribute('stdDeviation', '2');
  ds1.setAttribute('flood-color', 'rgba(0,0,0,0.22)');
  const ds2 = svgEl('feDropShadow');
  ds2.setAttribute('dx', '0');
  ds2.setAttribute('dy', '10');
  ds2.setAttribute('stdDeviation', '10');
  ds2.setAttribute('flood-color', 'rgba(0,0,0,0.12)');
  softShadow.appendChild(ds1);
  softShadow.appendChild(ds2);
  defs.appendChild(softShadow);

  const centerInset = svgEl('filter');
  centerInset.setAttribute('id', `${uid}-center-inset`);
  centerInset.setAttribute('x', '-30%');
  centerInset.setAttribute('y', '-30%');
  centerInset.setAttribute('width', '160%');
  centerInset.setAttribute('height', '160%');
  const cis1 = svgEl('feDropShadow');
  cis1.setAttribute('dx', '0');
  cis1.setAttribute('dy', '1');
  cis1.setAttribute('stdDeviation', '1.2');
  cis1.setAttribute('flood-color', 'rgba(0,0,0,0.14)');
  centerInset.appendChild(cis1);
  defs.appendChild(centerInset);

  const centerFill = svgEl('radialGradient');
  centerFill.setAttribute('id', `${uid}-center-fill`);
  centerFill.setAttribute('cx', '35%');
  centerFill.setAttribute('cy', '30%');
  centerFill.setAttribute('r', '85%');
  const cf0 = svgEl('stop');
  cf0.setAttribute('offset', '0%');
  cf0.setAttribute('stop-color', 'rgba(255,255,255,0.98)');
  const cf1 = svgEl('stop');
  cf1.setAttribute('offset', '55%');
  cf1.setAttribute('stop-color', 'rgba(248,249,251,0.98)');
  const cf2 = svgEl('stop');
  cf2.setAttribute('offset', '100%');
  cf2.setAttribute('stop-color', 'rgba(233,236,241,0.98)');
  centerFill.appendChild(cf0);
  centerFill.appendChild(cf1);
  centerFill.appendChild(cf2);
  defs.appendChild(centerFill);

  const outerRim = svgEl('linearGradient');
  outerRim.setAttribute('id', `${uid}-outer-rim`);
  outerRim.setAttribute('gradientUnits', 'userSpaceOnUse');
  outerRim.setAttribute('x1', String(cx));
  outerRim.setAttribute('y1', String(cy - outerR));
  outerRim.setAttribute('x2', String(cx));
  outerRim.setAttribute('y2', String(cy + outerR));
  const or0 = svgEl('stop');
  or0.setAttribute('offset', '0%');
  or0.setAttribute('stop-color', 'rgba(255,255,255,0.65)');
  const or1 = svgEl('stop');
  or1.setAttribute('offset', '55%');
  or1.setAttribute('stop-color', 'rgba(255,255,255,0.10)');
  const or2 = svgEl('stop');
  or2.setAttribute('offset', '100%');
  or2.setAttribute('stop-color', 'rgba(0,0,0,0.22)');
  outerRim.appendChild(or0);
  outerRim.appendChild(or1);
  outerRim.appendChild(or2);
  defs.appendChild(outerRim);

  const innerRim = svgEl('linearGradient');
  innerRim.setAttribute('id', `${uid}-inner-rim`);
  innerRim.setAttribute('gradientUnits', 'userSpaceOnUse');
  innerRim.setAttribute('x1', String(cx));
  innerRim.setAttribute('y1', String(cy - innerR));
  innerRim.setAttribute('x2', String(cx));
  innerRim.setAttribute('y2', String(cy + innerR));
  const ir0 = svgEl('stop');
  ir0.setAttribute('offset', '0%');
  ir0.setAttribute('stop-color', 'rgba(0,0,0,0.18)');
  const ir1 = svgEl('stop');
  ir1.setAttribute('offset', '50%');
  ir1.setAttribute('stop-color', 'rgba(255,255,255,0.06)');
  const ir2 = svgEl('stop');
  ir2.setAttribute('offset', '100%');
  ir2.setAttribute('stop-color', 'rgba(255,255,255,0.55)');
  innerRim.appendChild(ir0);
  innerRim.appendChild(ir1);
  innerRim.appendChild(ir2);
  defs.appendChild(innerRim);

  const grain = svgEl('filter');
  grain.setAttribute('id', `${uid}-grain`);
  grain.setAttribute('x', '0');
  grain.setAttribute('y', '0');
  grain.setAttribute('width', '100%');
  grain.setAttribute('height', '100%');
  const turb = svgEl('feTurbulence');
  turb.setAttribute('type', 'fractalNoise');
  turb.setAttribute('baseFrequency', '0.9');
  turb.setAttribute('numOctaves', '2');
  turb.setAttribute('seed', String(seed));
  turb.setAttribute('result', 'noise');
  const cm = svgEl('feColorMatrix');
  cm.setAttribute('in', 'noise');
  cm.setAttribute('type', 'matrix');
  cm.setAttribute('values', '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.32 0');
  cm.setAttribute('result', 'noiseA');
  const comp = svgEl('feComposite');
  comp.setAttribute('in', 'noiseA');
  comp.setAttribute('in2', 'SourceGraphic');
  comp.setAttribute('operator', 'in');
  grain.appendChild(turb);
  grain.appendChild(cm);
  grain.appendChild(comp);
  defs.appendChild(grain);

  svg.appendChild(defs);
  return {
    defs,
    ringMaskId: `${uid}-ring-mask`,
    softShadowId: `${uid}-soft-shadow`,
    centerInsetId: `${uid}-center-inset`,
    centerFillId: `${uid}-center-fill`,
    outerRimId: `${uid}-outer-rim`,
    innerRimId: `${uid}-inner-rim`,
    grainId: `${uid}-grain`
  };
}

function escapeHtml(input) {
  return String(input)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function safeDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, deltaDays) {
  const d = new Date(date);
  d.setDate(d.getDate() + deltaDays);
  return d;
}

function ensureChartTooltip() {
  if (chartTooltipEl && chartTooltipConnectorEl) return;
  chartTooltipEl = document.createElement('div');
  chartTooltipEl.className = 'chart-tooltip';
  chartTooltipEl.setAttribute('aria-hidden', 'true');

  chartTooltipConnectorEl = document.createElement('div');
  chartTooltipConnectorEl.className = 'chart-tooltip-connector';
  chartTooltipConnectorEl.setAttribute('aria-hidden', 'true');

  document.body.appendChild(chartTooltipEl);
  document.body.appendChild(chartTooltipConnectorEl);
}

function hideChartTooltip({ immediate = false } = {}) {
  if (!chartTooltipEl || !chartTooltipConnectorEl) return;
  if (chartTooltipHideTimer) {
    clearTimeout(chartTooltipHideTimer);
    chartTooltipHideTimer = null;
  }
  const doHide = () => {
    chartTooltipEl.classList.remove('visible');
    chartTooltipConnectorEl.classList.remove('visible');
    chartTooltipEl.setAttribute('aria-hidden', 'true');
    chartTooltipConnectorEl.setAttribute('aria-hidden', 'true');
  };
  if (immediate) {
    doHide();
    return;
  }
  chartTooltipHideTimer = setTimeout(doHide, 40);
}

function showChartTooltip({ flag, title, color, rows = [], hint = '', avoid = null }, anchor) {
  if (!anchor) return;
  ensureChartTooltip();
  if (!chartTooltipEl || !chartTooltipConnectorEl) return;
  if (chartTooltipHideTimer) {
    clearTimeout(chartTooltipHideTimer);
    chartTooltipHideTimer = null;
  }

  const safeFlag = flag ? String(flag) : '';
  const safeTitle = title ? String(title) : '';
  const safeColor = color ? String(color) : 'var(--ink-300)';
  const safeHint = hint ? String(hint) : '';

  chartTooltipEl.innerHTML = `
    <div class="chart-tooltip-flag-row">
      ${safeFlag ? `<span class="chart-tooltip-flag">${escapeHtml(safeFlag)}</span>` : ''}
    </div>
    <div class="chart-tooltip-value">
      <span class="chart-tooltip-dot" style="background:${safeColor}"></span>
      <span class="chart-tooltip-main">${escapeHtml(safeTitle)}</span>
    </div>
    ${rows.length || safeHint ? `<div class="chart-tooltip-rows">
      ${rows
        .map(
          (r) =>
            `<div class="chart-tooltip-row"><span class="chart-tooltip-key">${escapeHtml(
              r.key
            )}</span><span class="chart-tooltip-val">${escapeHtml(r.val)}</span></div>`
        )
        .join('')}
      ${safeHint ? `<div class="chart-tooltip-hint">${escapeHtml(safeHint)}</div>` : ''}
    </div>` : ''}
  `;

  const margin = 10;
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;

  const avoidRects = [];
  if (avoid && typeof avoid === 'object') {
    if (Array.isArray(avoid)) {
      for (const r of avoid) {
        if (r && Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.width) && Number.isFinite(r.height)) {
          avoidRects.push(r);
        }
      }
    } else if (
      Number.isFinite(avoid.x) &&
      Number.isFinite(avoid.y) &&
      Number.isFinite(avoid.width) &&
      Number.isFinite(avoid.height)
    ) {
      avoidRects.push(avoid);
    }
  }

  // Make it measurable.
  chartTooltipEl.style.left = '0px';
  chartTooltipEl.style.top = '0px';
  chartTooltipEl.classList.add('visible');
  chartTooltipConnectorEl.classList.add('visible');
  chartTooltipEl.setAttribute('aria-hidden', 'false');
  chartTooltipConnectorEl.setAttribute('aria-hidden', 'false');

  const rect = chartTooltipEl.getBoundingClientRect();
  const prefersRight = anchor.x < viewportW * 0.62;

  const candidates = [
    {
      placement: prefersRight ? 'right' : 'left',
      x: prefersRight ? anchor.x + 14 : anchor.x - 14 - rect.width,
      y: anchor.y - rect.height / 2
    },
    {
      placement: prefersRight ? 'left' : 'right',
      x: prefersRight ? anchor.x - 14 - rect.width : anchor.x + 14,
      y: anchor.y - rect.height / 2
    },
    {
      placement: 'top',
      x: anchor.x - rect.width / 2,
      y: anchor.y - rect.height - 14
    },
    {
      placement: 'bottom',
      x: anchor.x - rect.width / 2,
      y: anchor.y + 14
    }
  ];

  const clampCandidate = (c) => {
    return {
      placement: c.placement,
      x: clamp(c.x, margin, viewportW - rect.width - margin),
      y: clamp(c.y, margin, viewportH - rect.height - margin)
    };
  };

  const intersectArea = (a, b) => {
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.width, b.x + b.width);
    const y2 = Math.min(a.y + a.height, b.y + b.height);
    const w = Math.max(0, x2 - x1);
    const h = Math.max(0, y2 - y1);
    return w * h;
  };

  const scoreCandidate = (c) => {
    if (!avoidRects.length) return 0;
    const tip = { x: c.x, y: c.y, width: rect.width, height: rect.height };
    let score = 0;
    for (const r of avoidRects) score += intersectArea(tip, r);
    return score;
  };

  let best = null;
  for (const raw of candidates) {
    const c = clampCandidate(raw);
    const score = scoreCandidate(c);
    if (!best || score < best.score) {
      best = { ...c, score };
      if (score === 0) break;
    }
  }

  chartTooltipEl.style.left = `${best.x}px`;
  chartTooltipEl.style.top = `${best.y}px`;

  const tipRect = chartTooltipEl.getBoundingClientRect();
  let targetX = tipRect.left;
  let targetY = tipRect.top;

  if (best.placement === 'right') {
    targetX = tipRect.left;
    targetY = clamp(anchor.y, tipRect.top + 12, tipRect.bottom - 12);
  } else if (best.placement === 'left') {
    targetX = tipRect.right;
    targetY = clamp(anchor.y, tipRect.top + 12, tipRect.bottom - 12);
  } else if (best.placement === 'top') {
    targetX = clamp(anchor.x, tipRect.left + 12, tipRect.right - 12);
    targetY = tipRect.bottom;
  } else {
    targetX = clamp(anchor.x, tipRect.left + 12, tipRect.right - 12);
    targetY = tipRect.top;
  }

  const dx = targetX - anchor.x;
  const dy = targetY - anchor.y;
  const length = Math.max(0, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);

  chartTooltipConnectorEl.style.left = `${anchor.x}px`;
  chartTooltipConnectorEl.style.top = `${anchor.y}px`;
  chartTooltipConnectorEl.style.width = `${length}px`;
  chartTooltipConnectorEl.style.transform = `rotate(${angle}rad)`;
}

function ensureSourceDrilldown() {
  if (sourceDrilldownEl) return;
  sourceDrilldownEl = document.createElement('div');
  sourceDrilldownEl.className = 'chart-drilldown';
  sourceDrilldownEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sourceDrilldownEl);
}

function closeSourceDrilldown() {
  if (!sourceDrilldownEl) return;
  if (typeof sourceDrilldownLensCleanup === 'function') {
    sourceDrilldownLensCleanup();
    sourceDrilldownLensCleanup = null;
  }
  sourceDrilldownEl.classList.remove('open');
  sourceDrilldownEl.setAttribute('aria-hidden', 'true');
  sourceDrilldownEl.innerHTML = '';
  sourceDrilldownOpen = false;
}

function attachDrilldownLens(el) {
  if (!el) return () => {};

  // Defaults keep the highlight near the top-right like a macOS popover sheen.
  let lensX = 52;
  let lensY = 22;
  let lensTx = 0;
  let lensTy = 0;
  let lensS = 1.0;
  let rafId = 0;

  const apply = () => {
    rafId = 0;
    el.style.setProperty('--lens-x', `${lensX}%`);
    el.style.setProperty('--lens-y', `${lensY}%`);
    el.style.setProperty('--lens-tx', `${lensTx.toFixed(2)}px`);
    el.style.setProperty('--lens-ty', `${lensTy.toFixed(2)}px`);
    el.style.setProperty('--lens-s', `${lensS.toFixed(3)}`);
  };

  const scheduleApply = () => {
    if (rafId) return;
    rafId = window.requestAnimationFrame(apply);
  };

  const onPointerMove = (e) => {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width);
    const y = (e.clientY - rect.top) / Math.max(1, rect.height);

    // Clamp.
    lensX = Math.max(0, Math.min(100, x * 100));
    lensY = Math.max(0, Math.min(100, y * 100));

    // Depth/refraction illusion: slight shift + slight scale around the lens point.
    const dx = x - 0.5;
    const dy = y - 0.5;
    const dist = Math.min(1, Math.hypot(dx, dy) / 0.7071);

    lensTx = dx * 18; // px
    lensTy = dy * 18; // px
    lensS = 1.06 - dist * 0.03;
    scheduleApply();
  };

  const onPointerLeave = () => {
    lensX = 52;
    lensY = 22;
    lensTx = 0;
    lensTy = 0;
    lensS = 1.03;
    scheduleApply();
  };

  el.addEventListener('pointermove', onPointerMove, { passive: true });
  el.addEventListener('pointerleave', onPointerLeave, { passive: true });
  // Initialize vars once so CSS gradients resolve deterministically.
  scheduleApply();

  return () => {
    el.removeEventListener('pointermove', onPointerMove);
    el.removeEventListener('pointerleave', onPointerLeave);
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  };
}

function openSourceDrilldown(payload, point, { avoid = null } = {}) {
  ensureSourceDrilldown();
  if (!sourceDrilldownEl) return;

  // Ensure prior lens listeners are removed before re-opening.
  if (typeof sourceDrilldownLensCleanup === 'function') {
    sourceDrilldownLensCleanup();
    sourceDrilldownLensCleanup = null;
  }

  const title = payload?.title ? String(payload.title) : 'Details';
  const subtitle = payload?.subtitle ? String(payload.subtitle) : '';
  const color = payload?.color ? String(payload.color) : 'var(--ink-300)';
  const metrics = Array.isArray(payload?.metrics) ? payload.metrics : [];
  const items = Array.isArray(payload?.items) ? payload.items : [];
  const viewAll = payload?.viewAll && typeof payload.viewAll === 'object' ? payload.viewAll : null;
  const viewAllItems = Array.isArray(viewAll?.items) ? viewAll.items : null;
  const viewAllLabel = viewAll?.label ? String(viewAll.label) : 'View all';

  const renderItemsHtml = (rows) =>
    (Array.isArray(rows) ? rows : [])
      .map((it) => {
        const href = it.href ? String(it.href) : '#';
        const topLeft = it.topLeft ? String(it.topLeft) : '';
        const topRight = it.topRight ? String(it.topRight) : '';
        const bottom = it.bottom ? String(it.bottom) : '';
        const badges = Array.isArray(it.badges) ? it.badges : [];
        const jobId = Number.isFinite(Number(it.jobId)) ? String(Number(it.jobId)) : '';
        const isViewed = Boolean(it.viewed);
        return `
          <a class="chart-drilldown-item${isViewed ? ' viewed' : ''}" ${jobId ? `data-job-id="${escapeHtml(
            jobId
          )}"` : ''} href="${escapeHtml(href)}" target="_blank" rel="noreferrer">
            <div class="chart-drilldown-item-top">
              <div class="chart-drilldown-item-left">${escapeHtml(topLeft)}</div>
              <div class="chart-drilldown-item-right">${escapeHtml(topRight)}</div>
            </div>
            ${badges.length ? `<div class="chart-drilldown-badges">${badges
              .map((b) => `<span class="chart-drilldown-badge">${escapeHtml(b)}</span>`)
              .join('')}</div>` : ''}
            ${bottom ? `<div class="chart-drilldown-item-bottom">${escapeHtml(bottom)}</div>` : ''}
          </a>
        `;
      })
      .join('');

  sourceDrilldownEl.innerHTML = `
    <div class="chart-drilldown-lens" aria-hidden="true"></div>
    <div class="chart-drilldown-sticky">
      <div class="chart-drilldown-head">
        <div class="chart-drilldown-title-row">
          <span class="chart-drilldown-dot" style="background:${color}"></span>
          <div class="chart-drilldown-title">${escapeHtml(title)}</div>
        </div>
        <button class="chart-drilldown-close" type="button" aria-label="Close">✕</button>
      </div>
      ${subtitle ? `<div class="chart-drilldown-sub">${escapeHtml(subtitle)}</div>` : ''}
      ${metrics.length ? `<div class="chart-drilldown-metrics">
        ${metrics
          .map(
            (m) =>
              `<div class="chart-drilldown-metric"><span class="k">${escapeHtml(
                m.key
              )}</span><span class="v">${escapeHtml(m.val)}</span></div>`
          )
          .join('')}
      </div>` : ''}
    </div>
    <div class="chart-drilldown-grid" data-role="grid">
      ${renderItemsHtml(items)}
    </div>
    ${viewAllItems && viewAllItems.length > items.length ? `
      <div class="chart-drilldown-footer" data-role="footer">
        <button class="btn" type="button" data-role="view-all">${escapeHtml(viewAllLabel)}</button>
      </div>
    ` : ''}
  `;

  sourceDrilldownEl.querySelector('.chart-drilldown-close')?.addEventListener('click', closeSourceDrilldown);

  // Persist and visually reflect “viewed” jobs anywhere they appear.
  sourceDrilldownEl.querySelectorAll('a[data-job-id]').forEach((a) => {
    const jobId = Number(a.getAttribute('data-job-id'));
    if (!Number.isFinite(jobId)) return;

    const markViewed = () => {
      a.classList.add('viewed');
      markJobAsViewed(jobId);
    };

    a.addEventListener('mousedown', (e) => {
      // Left or middle click opens a job.
      if (e.button === 0 || e.button === 1) markViewed();
    });
    a.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') markViewed();
    });
  });

  const viewAllBtn = sourceDrilldownEl.querySelector('button[data-role="view-all"]');
  if (viewAllBtn && viewAllItems && viewAllItems.length) {
    viewAllBtn.addEventListener('click', () => {
      const grid = sourceDrilldownEl.querySelector('[data-role="grid"]');
      if (!grid) return;
      grid.innerHTML = renderItemsHtml(viewAllItems);
      // Re-bind viewed tracking for newly-rendered items.
      grid.querySelectorAll('a[data-job-id]').forEach((a) => {
        const jobId = Number(a.getAttribute('data-job-id'));
        if (!Number.isFinite(jobId)) return;
        const markViewed = () => {
          a.classList.add('viewed');
          markJobAsViewed(jobId);
        };
        a.addEventListener('mousedown', (e) => {
          if (e.button === 0 || e.button === 1) markViewed();
        });
        a.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') markViewed();
        });
      });
      // Remove footer after expansion.
      sourceDrilldownEl.querySelector('[data-role="footer"]')?.remove();
    });
  }

  const margin = 10;
  const x0 = clamp(Number(point?.x || 0), margin, window.innerWidth - margin);
  const y0 = clamp(Number(point?.y || 0), margin, window.innerHeight - margin);

  // Start at the click point so we can measure size.
  sourceDrilldownEl.style.left = `${x0}px`;
  sourceDrilldownEl.style.top = `${y0}px`;
  sourceDrilldownEl.classList.add('open');
  sourceDrilldownEl.setAttribute('aria-hidden', 'false');
  sourceDrilldownOpen = true;

  sourceDrilldownLensCleanup = attachDrilldownLens(sourceDrilldownEl);

  const rect = sourceDrilldownEl.getBoundingClientRect();

  const avoidRects = [];
  if (avoid && typeof avoid === 'object') {
    if (Array.isArray(avoid)) {
      for (const r of avoid) {
        if (r && Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.width) && Number.isFinite(r.height)) {
          avoidRects.push(r);
        }
      }
    } else if (
      Number.isFinite(avoid.x) &&
      Number.isFinite(avoid.y) &&
      Number.isFinite(avoid.width) &&
      Number.isFinite(avoid.height)
    ) {
      avoidRects.push(avoid);
    }
  }

  const intersectArea = (a, b) => {
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.width, b.x + b.width);
    const y2 = Math.min(a.y + a.height, b.y + b.height);
    const w = Math.max(0, x2 - x1);
    const h = Math.max(0, y2 - y1);
    return w * h;
  };

  const scoreCandidate = (c) => {
    if (!avoidRects.length) return 0;
    const panel = { x: c.x, y: c.y, width: rect.width, height: rect.height };
    let score = 0;
    for (const r of avoidRects) score += intersectArea(panel, r);
    return score;
  };

  const candidates = [
    { placement: 'right', x: x0 + 12, y: y0 - 18 },
    { placement: 'left', x: x0 - rect.width - 12, y: y0 - 18 },
    { placement: 'bottom', x: x0 - rect.width * 0.5, y: y0 + 12 },
    { placement: 'top', x: x0 - rect.width * 0.5, y: y0 - rect.height - 12 }
  ].map((c) => ({
    placement: c.placement,
    x: clamp(c.x, margin, window.innerWidth - rect.width - margin),
    y: clamp(c.y, margin, window.innerHeight - rect.height - margin)
  }));

  let best = null;
  for (const c of candidates) {
    const score = scoreCandidate(c);
    if (!best || score < best.score) {
      best = { ...c, score };
      if (score === 0) break;
    }
  }

  sourceDrilldownEl.style.left = `${best.x}px`;
  sourceDrilldownEl.style.top = `${best.y}px`;
}

function svgToScreenPoint(svg, x, y) {
  try {
    if (!svg || typeof svg.createSVGPoint !== 'function') return null;
    const pt = svg.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const sp = pt.matrixTransform(ctm);
    return { x: Math.round(sp.x), y: Math.round(sp.y) };
  } catch {
    return null;
  }
}

function formatAgeCompact(dateValue) {
  const days = ageInDays(dateValue);
  if (days == null) return '';
  if (days < 1) return 'today';
  if (days === 1) return '1d';
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  return `${months}mo`;
}

function formatCount(value) {
  const count = Number(value || 0);
  if (!Number.isFinite(count)) return '0';
  return count.toLocaleString();
}

function chartEmptyState(message, title = 'No data') {
  const wrap = document.createElement('div');
  wrap.className = 'empty-state';

  const t = document.createElement('div');
  t.className = 'empty-state-title';
  t.textContent = title;

  const copy = document.createElement('div');
  copy.className = 'empty-state-copy';
  copy.textContent = message || '';

  wrap.appendChild(t);
  wrap.appendChild(copy);
  return wrap;
}

function normalizeTrend(input) {
  const trend = input && typeof input === 'object' ? input : {};
  const current = Number(trend.current || 0);
  const previous = Number(trend.previous || 0);
  const delta = Number(trend.delta || 0);
  const percent = Number(trend.percent || 0);
  const direction = trend.direction === 'up' || trend.direction === 'down' ? trend.direction : 'flat';
  const windowLabel = String(trend.windowLabel || '7d');
  return {
    current: Number.isFinite(current) ? current : 0,
    previous: Number.isFinite(previous) ? previous : 0,
    delta: Number.isFinite(delta) ? delta : 0,
    percent: Number.isFinite(percent) ? percent : 0,
    direction,
    windowLabel
  };
}

function getTrendTone(metric, trend) {
  if (trend.direction === 'flat') return 'flat';
  const isPositive = trend.direction === 'up';
  if (metric.inverse) {
    return isPositive ? 'caution' : 'up';
  }
  return isPositive ? 'up' : 'down';
}

// Chart Detail Panel Functions
function showChartDetails(title, html) {
  if (refs.detailTitle) refs.detailTitle.textContent = title;
  if (refs.detailBody) refs.detailBody.innerHTML = html;
  if (refs.detailPanel) {
    refs.detailPanel.classList.add('panel-open');
  }
}

function closeChartDetails() {
  if (refs.detailPanel) {
    refs.detailPanel.classList.remove('panel-open');
  }
  if (refs.detailBody) refs.detailBody.innerHTML = '';
}

function toggleChartDetails(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.classList.toggle('expanded');
  }
}

function setupDetailPanelControls() {
  if (refs.detailCloseBtn) {
    refs.detailCloseBtn.addEventListener('click', closeChartDetails);
  }
  if (refs.detailPanel) {
    refs.detailPanel.addEventListener('click', (e) => {
      if (e.target === refs.detailPanel) {
        closeChartDetails();
      }
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && refs.detailPanel?.classList.contains('panel-open')) {
      closeChartDetails();
    }
  });
}

function createMetricCard(metric) {
  const trend = normalizeTrend(metric.trend);
  const tone = getTrendTone(metric, trend);
  const deltaPrefix = trend.delta > 0 ? '+' : '';
  const percentPrefix = trend.percent > 0 ? '+' : '';
  const arrow = trend.direction === 'up' ? '▲' : trend.direction === 'down' ? '▼' : '●';
  const meterWidth = trend.direction === 'flat' ? 0 : Math.max(8, Math.min(100, Math.abs(trend.percent)));

  const card = document.createElement('article');
  card.className = `kpi-card kpi-${metric.color}${metric.featured ? ' featured' : ''}`;
  card.innerHTML = `
    <p class="kpi-label">${metric.label}</p>
    <p class="kpi-value">${formatCount(metric.value)}</p>
    <p class="kpi-note">${metric.note}</p>
    <div class="kpi-meta-row">
      <div class="kpi-trend trend-${tone}">
        <span class="kpi-trend-arrow">${arrow}</span>
        <span>${deltaPrefix}${trend.delta} (${percentPrefix}${trend.percent}%)</span>
      </div>
      <span class="kpi-baseline">prev ${formatCount(trend.previous)} / ${trend.windowLabel}</span>
    </div>
    <div class="kpi-meter"><span class="kpi-meter-fill tone-${tone}" style="width: ${meterWidth}%"></span></div>
  `;
  return card;
}

function renderSummary(summary) {
  if (!refs.summaryStats) return; // Panel removed, skip

  refs.summaryStats.innerHTML = '';
  const trends = summary.trends || {};
  const metrics = [
    {
      label: 'Applications',
      value: summary.applications ?? 0,
      note: 'Total roles tracked',
      trend: trends.applications,
      color: 'blue',
      featured: true
    },
    {
      label: 'Active Pipeline',
      value: (summary.applicationStatus || [])
        .filter((row) => ['lead', 'researching', 'applied', 'interview', 'offer'].includes(String(row.status)))
        .reduce((sum, row) => sum + Number(row.count || 0), 0),
      note: 'Open opportunities',
      trend: trends.applications,
      color: 'cyan'
    },
    {
      label: 'Upcoming Events',
      value: summary.upcomingEvents ?? 0,
      note: 'Near-term commitments',
      trend: trends.calendarLoad,
      color: 'amber',
      inverse: true
    }
  ];

  for (const metric of metrics) {
    refs.summaryStats.appendChild(createMetricCard(metric));
  }
}

function renderSystemStatus(summary, automationStatus) {
  const latestRun = automationStatus?.latestRun;
  let automationText = 'No automation run yet';

  if (automationStatus?.running && automationStatus?.activeRun) {
    automationText = `${getAutomationProfileLabel(automationStatus.activeRun.profile)} run #${automationStatus.activeRun.id} is running`;
  } else if (latestRun) {
    const profileLabel = getAutomationProfileLabel(latestRun.profile);
    const statusLabel = getAutomationStatusLabel(latestRun.status).toLowerCase();
    automationText = `${profileLabel} run #${latestRun.id} ${statusLabel}`;
  }

  refs.status.className = 'hero-subtitle';
  refs.status.classList.remove('status-danger', 'status-good');
  if (latestRun?.status === 'failed') refs.status.classList.add('status-danger');
  if (latestRun?.status === 'completed') refs.status.classList.add('status-good');
  refs.status.textContent =
    `${summary.applications ?? 0} applications across ${summary.companies ?? 0} companies. ${automationText}.`;
}

function createActionItem(action, order) {
  const li = document.createElement('li');
  li.className = 'card-item';
  li.innerHTML = `
    <p class="item-title">${order}. ${action.title}</p>
    <p class="item-meta">${action.detail}</p>
  `;

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  if (action.href) {
    const link = document.createElement('a');
    link.className = 'btn inline primary';
    link.href = action.href;
    link.textContent = action.cta;
    actions.appendChild(link);
    li.appendChild(actions);
    return li;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn inline primary';
  button.textContent = action.cta;
  button.addEventListener('click', async () => {
    try {
      button.disabled = true;
      button.textContent = 'Working...';
      await action.run();
      await refresh();
    } catch (error) {
      alert(`Action failed: ${error.message}`);
    } finally {
      button.disabled = false;
      button.textContent = action.cta;
    }
  });
  actions.appendChild(button);
  li.appendChild(actions);
  return li;
}

function buildActionQueue({ applications, jobs, events, drafts, automationStatus }) {
  const actions = [];

  // URGENT BLOCKERS (Priority 0-15) - Deal with immediately

  if (automationStatus?.latestRun?.status === 'failed') {
    actions.push({
      priority: 0,
      title: 'Recover Failed Automation',
      detail: 'Last automation run failed. Check the report and re-run.',
      cta: 'View Report',
      href: '/automation-run.html?id=' + (automationStatus.latestRun?.id || '')
    });
  }

  const urgentEvent = events
    ?.filter((event) => event.status === 'pending')
    .find((event) => {
      const delta = daysUntil(event.event_date);
      return delta != null && delta <= 2;
    });
  if (urgentEvent) {
    const delta = daysUntil(urgentEvent.event_date);
    actions.push({
      priority: 5,
      title: 'Prep Upcoming Event',
      detail: `${urgentEvent.title} ${delta <= 0 ? 'is today' : `in ${delta} day${delta === 1 ? '' : 's'}`}`,
      cta: 'Open Pipeline',
      href: '/pipeline.html'
    });
  }

  // Check for overdue follow-ups
  if (applications) {
    const needsFollowUp = applications.filter((app) => {
      if (!['screened', 'interviewing'].includes(app.status)) return false;
      const lastActivity = new Date(app.updated_at || app.created_at);
      const daysSince = Math.floor((Date.now() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));
      return daysSince > 5; // 5+ days without activity
    }).length;

    if (needsFollowUp > 0) {
      actions.push({
        priority: 8,
        title: 'Send Follow-Up Messages',
        detail: `${needsFollowUp} application${needsFollowUp > 1 ? 's' : ''} need follow-up (5+ days inactive)`,
        cta: 'Review',
        href: '/pipeline.html'
      });
    }
  }

  // HIGH-VALUE CONVERSIONS (Priority 20-35) - Capture opportunity

  if (drafts && drafts.length > 0) {
    const draft = drafts[0];
    actions.push({
      priority: 22,
      title: 'Convert Newest Captured Form',
      detail: `${draft.roleHint || 'Unknown role'} from ${draft.companyHint || draft.sourceHost || 'web form'}`,
      cta: 'Create App',
      run: () => createApplicationFromDraft(draft.formKey)
    });

    if (drafts.length > 1) {
      actions.push({
        priority: 28,
        title: `Convert Remaining Forms (${drafts.length - 1} more)`,
        detail: 'Additional captured forms waiting in your Capture inbox',
        cta: 'Open Capture',
        href: '/capture.html'
      });
    }
  }

  const topJob = [...(jobs || [])]
    .filter((job) => job.status === 'new')
    .sort((a, b) => Number(b.match_score || 0) - Number(a.match_score || 0))
    .slice(0, 1);

  if (topJob[0]) {
    const job = topJob[0];
    actions.push({
      priority: 20,
      title: 'Promote Top Radar Match',
      detail: `${job.title} at ${job.company_name} (${Math.round(job.match_score || 0)}% match)`,
      cta: 'Create Lead',
      run: () => createApplicationFromJob(job.id)
    });
  }

  // Check for high-signal jobs ready for promotion
  const highSignalJobs = (jobs || []).filter(j => j.status === 'new' && Number(j.match_score || 0) >= 70).length;
  if (highSignalJobs > 1) {
    actions.push({
      priority: 25,
      title: `Review ${highSignalJobs} High-Signal Opportunities`,
      detail: `${highSignalJobs} jobs scoring 70%+ match waiting in your radar`,
      cta: 'Open Radar',
      href: '/pipeline.html'
    });
  }

  // PIPELINE MAINTENANCE (Priority 40-65) - Keep momentum

  const staleLeads = applications
    ?.filter((app) => {
      if (!['lead', 'researching'].includes(app.status)) return false;
      const age = ageInDays(app.applied_at || app.updated_at || app.created_at);
      return age != null && age >= 14;
    }).length || 0;

  if (staleLeads > 0) {
    actions.push({
      priority: 40,
      title: 'Review Stale Leads',
      detail: `${staleLeads} lead/researching applications are 14+ days old — make stage decisions`,
      cta: 'Open Pipeline',
      href: '/pipeline.html'
    });
  }

  // Check for applications in "applied" status ready to check on
  const appliedApps = applications?.filter(a => a.status === 'applied').length || 0;
  if (appliedApps > 3) {
    actions.push({
      priority: 50,
      title: 'Check Application Status',
      detail: `${appliedApps} applications sent. Update status on any responses.`,
      cta: 'Review Status',
      href: '/pipeline.html'
    });
  }

  // Check for pending responses to applications
  const pendingResponses = applications?.filter(a => a.status === 'applied').slice(0, 5).length || 0;
  if (pendingResponses > 0 && pendingResponses <= 3) {
    const oldest = applications
      ?.filter(a => a.status === 'applied')
      .sort((a, b) => new Date(a.applied_at) - new Date(b.applied_at))[0];
    if (oldest) {
      const daysSinceApply = ageInDays(oldest.applied_at);
      if (daysSinceApply && daysSinceApply >= 3) {
        actions.push({
          priority: 48,
          title: 'Follow Up on Oldest Application',
          detail: `"${oldest.title}" — applied ${daysSinceApply} days ago, no response yet`,
          cta: 'Send Note',
          href: '/pipeline.html'
        });
      }
    }
  }

  // PROFILE & READINESS (Priority 70-90) - Build credibility

  // Check if profile is incomplete
  const hasApplications = applications && applications.length > 0;
  if (!hasApplications) {
    actions.push({
      priority: 70,
      title: 'Complete Your Profile',
      detail: 'Set up your job preferences and optimization criteria before applying.',
      cta: 'Go to Profile',
      href: '/profile.html'
    });
  }

  // AUTOMATION SETUP (Priority 100+) - Enable efficiency

  if (!automationStatus?.profiles || automationStatus.profiles.length === 0) {
    actions.push({
      priority: 100,
      title: 'Create Your First Automation Profile',
      detail: 'Set up background job matching and automated outreach to hiring managers.',
      cta: 'Set Up Automation',
      href: '/automation.html'
    });
  } else if (automationStatus?.lastRun) {
    const daysSinceRun = ageInDays(automationStatus.lastRun?.completed_at || automationStatus.lastRun?.started_at);
    if (daysSinceRun && daysSinceRun >= 3) {
      actions.push({
        priority: 105,
        title: 'Run Automation Sync',
        detail: `Last run was ${daysSinceRun} days ago. Keep your data fresh.`,
        cta: 'Run Now',
        run: () => triggerAutomation('full')
      });
    }
  }

  // STRATEGIC GROWTH (Priority 120+) - Scale up

  const jobCount = jobs?.length || 0;
  if (jobCount < 20) {
    actions.push({
      priority: 120,
      title: 'Expand Job Sources',
      detail: `Only ${jobCount} jobs tracked. Add more sources to increase match volume.`,
      cta: 'Configure Sources',
      href: '/profile.html'
    });
  }

  return actions.sort((a, b) => Number(a.priority || 0) - Number(b.priority || 0));
}

function renderNextSteps(payload) {
  if (!refs.nextStepsList) return;
  refs.nextStepsList.innerHTML = '';
  const actions = buildActionQueue(payload);

  if (!actions.length) {
    // Show actionable suggestions when no urgent blockers
    const suggestions = [
      {
        priority: 100,
        title: 'Run Full Automation',
        detail: 'Execute full automation profile to sync jobs and match applications with backgrounds.',
        cta: 'Run Now',
        run: () => triggerAutomation('full')
      },
      {
        priority: 90,
        title: 'Review & Refresh Job Board',
        detail: 'Check latest new jobs in your radar and consider adding high-match opportunities to pipeline.',
        cta: 'Open Radar',
        href: '/dashboard.html'
      },
      {
        priority: 80,
        title: 'Update Status on Pipeline',
        detail: 'Move opportunities through stages or mark closed opportunities to keep pipeline fresh.',
        cta: 'Open Pipeline',
        href: '/pipeline.html'
      }
    ];

    for (const [index, action] of suggestions.slice(0, 2).entries()) {
      refs.nextStepsList.appendChild(createActionItem(action, index + 1));
    }
    return;
  }

  for (const [index, action] of actions.slice(0, 6).entries()) {
    refs.nextStepsList.appendChild(createActionItem(action, index + 1));
  }
}

function renderInsights({ applications, jobs, drafts, automationStatus }) {
  const staleLeads = applications.filter((app) => {
    if (!['lead', 'researching'].includes(app.status)) return false;
    const age = ageInDays(app.applied_at || app.updated_at || app.created_at);
    return age != null && age >= 14;
  }).length;
  const highSignalJobs = jobs.filter(
    (job) => job.status === 'new' && Number(job.match_score || 0) >= 70
  ).length;
  const latest = automationStatus?.latestRun;

  const insights = [
    {
      title: 'Pipeline Aging Risk',
      detail:
        staleLeads > 0
          ? `${staleLeads} lead/researching records are stale and need stage decisions.`
          : 'No stale lead pressure detected.',
      tone: staleLeads > 0 ? 'warn' : 'good',
      tag: staleLeads > 0 ? 'Needs Action' : 'Healthy'
    },
    {
      title: 'Radar Signal Strength',
      detail:
        highSignalJobs > 0
          ? `${highSignalJobs} high-score jobs are ready for promotion into pipeline.`
          : 'No high-score radar items above 70% right now.',
      tone: highSignalJobs > 0 ? 'accent' : 'neutral',
      tag: `${highSignalJobs} high-signal`
    },
    {
      title: 'Capture Conversion Load',
      detail:
        drafts.length > 0
          ? `${drafts.length} capture drafts are waiting for conversion to applications.`
          : 'Capture inbox is clear.',
      tone: drafts.length > 0 ? 'warn' : 'good',
      tag: `${drafts.length} drafts`
    },
    {
      title: 'Automation Reliability',
      detail: latest
        ? `Latest run #${latest.id} finished with status ${String(latest.status || 'unknown').toLowerCase()}.`
        : 'No automation telemetry yet. Run Quick to establish baseline.',
      tone: latest?.status === 'failed' ? 'danger' : latest?.status === 'completed' ? 'good' : 'neutral',
      tag: latest ? String(latest.status || 'unknown') : 'no runs'
    }
  ];

  renderInsightList(refs.insights, insights);
}

function renderAutomationStatus(statusPayload) {
  if (!refs.automationStatus) return;
  const latest = statusPayload?.latestRun;
  const runningLike =
    (statusPayload?.running && statusPayload?.activeRun) ||
    (latest?.status === 'running' && statusPayload?.activeProgress);
  refs.automationStatus.innerHTML = '';
  if (refs.automationProgress) {
    refs.automationProgress.innerHTML = '';
    refs.automationProgress.style.display = 'none';
  }

  if (runningLike) {
    const runId = statusPayload?.activeRun?.id || latest?.id;
    const profileLabel = getAutomationProfileLabel(
      statusPayload?.activeRun?.profile || latest?.profile
    );
    const progress = statusPayload.activeProgress;
    const progressDetail = progress?.currentStepName
      ? ` Step ${progress.currentStepIndex}/${progress.totalSteps}: ${progress.currentStepName}.`
      : '';
    const text = document.createElement('span');
    text.className = 'status-good';
    text.textContent = `${profileLabel} run #${runId} is running.${progressDetail}`;
    refs.automationStatus.appendChild(text);
    refs.automationStatus.append(' ');
    const link = document.createElement('a');
    link.className = 'text-link';
    link.href = `/automation-run.html?id=${runId}`;
    link.textContent = 'Open live run';
    refs.automationStatus.appendChild(link);

    if (refs.automationProgress && progress?.totalSteps) {
      const doneSteps =
        Number(progress.completedSteps || 0) +
        Number(progress.failedSteps || 0) +
        Number(progress.skippedSteps || 0);
      const percent = Math.max(
        2,
        Math.min(100, Math.round((doneSteps / Number(progress.totalSteps || 1)) * 100))
      );
      refs.automationProgress.style.display = '';
      refs.automationProgress.innerHTML = `
        <div class="live-progress-row">
          <span>Automation running</span>
          <span>${doneSteps}/${progress.totalSteps} complete</span>
        </div>
        <div class="live-progress-bar"><span style="width:${percent}%"></span></div>
      `;
    }
    return;
  }

  if (!latest) {
    refs.automationStatus.textContent = 'No automation runs yet.';
    return;
  }

  const profileLabel = getAutomationProfileLabel(latest.profile);
  const statusLabel = getAutomationStatusLabel(latest.status).toLowerCase();
  const text = document.createElement('span');
  const tone = getAutomationStatusClass(latest.status);
  if (tone) text.classList.add(tone);
  text.textContent = `${profileLabel} run #${latest.id} ${statusLabel} on ${formatDate(latest.started_at)}.`;
  refs.automationStatus.appendChild(text);
  refs.automationStatus.append(' ');
  const link = document.createElement('a');
  link.className = 'text-link';
  link.href = `/automation-run.html?id=${latest.id}`;
  link.textContent = 'Open run report';
  refs.automationStatus.appendChild(link);
}

function renderAutomationHistory(historyPayload) {
  if (!refs.automationHistory) return;
  refs.automationHistory.innerHTML = '';
  const runs = historyPayload || [];

  if (!runs.length) {
    refs.automationHistory.appendChild(emptyState('No automation history yet.'));
    return;
  }

  for (const run of runs.slice(0, 6)) {
    const counts = getAutomationCounts(run);
    const profile = String(run.profile || 'quick').toLowerCase();
    const status = String(run.status || 'unknown').toLowerCase();
    const durationText = formatDuration(run.started_at, run.completed_at);
    const timelineText = run.completed_at
      ? `Started ${formatDate(run.started_at)} and finished in ${durationText}.`
      : `Started ${formatDate(run.started_at)} and still running.`;

    const li = document.createElement('li');
    li.className = 'card-item';
    li.innerHTML = `
      <a class="card-item-link" href="/automation-run.html?id=${run.id}">
        <p class="item-title">Run #${run.id} - ${profile} - ${status}</p>
        <p class="item-meta">${timelineText}</p>
        <p class="item-meta">Completed ${counts.completedSteps}, failed ${counts.failedSteps}, skipped ${counts.skippedSteps}</p>
      </a>
    `;
    refs.automationHistory.appendChild(li);
  }
}

async function refresh() {
  try {
    const [summary, applications, jobs, events, drafts, automationStatus, automationHistory] = await Promise.all([
      fetchJson('/api/summary'),
      fetchJson('/api/applications?limit=180'),
      fetchJson('/api/jobs?limit=140'),
      fetchJson('/api/events?limit=140'),
      fetchJson('/api/capture/drafts?limit=40'),
      fetchJson('/api/automation/status'),
      fetchJson('/api/automation/history?limit=12')
    ]);

    renderSystemStatus(summary, automationStatus);
    renderSummary(summary);
    renderNextSteps({ applications, jobs, events, drafts, automationStatus });
    renderAlerts({ applications, jobs, drafts, automationStatus });
    renderRuns(automationHistory);
    renderAnalytics({ applications, jobs, automationStatus });
    renderAutomationStatus(automationStatus);
    renderAutomationHistory(automationHistory);
    setupDetailPanelControls();
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Dashboard refresh failed: ${error.message}`;
  }
}

function renderAlerts(data) {
  if (!refs.alertsList) return;

  const risk = [];
  const opportunity = [];
  const warning = [];

  // Risk: Drafts backlog
  if (data.drafts && data.drafts.length > 5) {
    risk.push({ type: 'risk', title: 'Pending Forms Backlog', message: `${data.drafts.length} forms waiting to be converted into applications.` });
  }

  // Risk: Stale leads
  if (data.applications) {
    const staleCount = data.applications.filter((app) => {
      if (!['lead', 'researching'].includes(app.status)) return false;
      const age = ageInDays(app.applied_at || app.updated_at || app.created_at);
      return age != null && age >= 14;
    }).length;
    if (staleCount > 0) {
      risk.push({ type: 'risk', title: 'Stale Pipeline Leads', message: `${staleCount} applications in lead/researching status for 14+ days need decisions.` });
    }
  }

  // Risk: Recent automation failures
  if (data.automationStatus?.latestRun?.status === 'failed') {
    risk.push({ type: 'risk', title: 'Automation Run Failed', message: 'Latest automation run failed. Check logs and re-run after fixing.' });
  }

  // Opportunity: High signal jobs
  if (data.jobs) {
    const highSignal = data.jobs.filter(j => j.status === 'new' && Number(j.match_score || 0) >= 70).length;
    if (highSignal > 0) {
      opportunity.push({ type: 'opportunity', title: 'High-Signal Opportunities', message: `${highSignal} new jobs scoring 70%+ match. Review and add to pipeline.` });
    }

    // Opportunity: Small job pool
    if (data.jobs.length < 15) {
      opportunity.push({ type: 'opportunity', title: 'Expand Job Sources', message: `Only ${data.jobs.length} jobs in your radar. Add more sources to increase match volume.` });
    }
  }

  // Opportunity: Fresh capture inbox
  if (data.drafts && data.drafts.length > 0 && data.drafts.length <= 5) {
    opportunity.push({ type: 'opportunity', title: 'Fresh Captures Ready', message: `${data.drafts.length} forms captured and ready to convert.` });
  }

  // Warning: No applications yet
  if (!data.applications || data.applications.length === 0) {
    warning.push({ type: 'warning', title: 'No Applications Yet', message: 'Create your first application to start building your pipeline.' });
  }

  // Warning: Few applications
  if (data.applications && data.applications.length < 5) {
    warning.push({ type: 'warning', title: 'Build Pipeline Momentum', message: `Currently tracking ${data.applications.length} applications. Aim for 10-15 in active stages.` });
  }

  // Warning: No profile settings configured
  if (data.automationStatus && (!data.automationStatus.profiles || data.automationStatus.profiles.length === 0)) {
    warning.push({ type: 'warning', title: 'Set Up Automation Profiles', message: 'Create automation profiles to unlock background job matching and outreach.' });
  }

  // Update alert counts
  document.querySelectorAll('.alert-count').forEach(badge => {
    const type = badge.getAttribute('data-alert-type');
    let count = 0;
    if (type === 'risk') count = risk.length;
    else if (type === 'opportunity') count = opportunity.length;
    else if (type === 'warning') count = warning.length;
    badge.textContent = count;
  });

  // Update alert list
  refs.alertsList.innerHTML = '';
  const allAlerts = [...risk, ...opportunity, ...warning];
  if (allAlerts.length === 0) {
    const li = document.createElement('li');
    li.className = 'card card-good';
    li.innerHTML = '<p class="card-title">Everything in Order</p><p class="card-copy">No issues detected. Keep up the momentum!</p>';
    refs.alertsList.appendChild(li);
  } else {
    allAlerts.forEach(alert => {
      const li = document.createElement('li');
      li.className = `card card-${alert.type}`;
      li.innerHTML = `<p class="card-title">${alert.title}</p><p class="card-copy">${alert.message}</p>`;
      refs.alertsList.appendChild(li);
    });
  }

  // Add click handlers to alert icons and dropdown (one-time setup)
  if (!window._alertDropdownSetUp) {
    // Alert icon handlers - toggle alerts dropdown only
    const alertButtons = document.querySelectorAll('[data-alert]');
    alertButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        // Close next steps dropdown if it's open
        if (refs.nextStepsDropdown && refs.nextStepsDropdown.classList.contains('dropdown-expanded')) {
          refs.nextStepsDropdown.classList.remove('dropdown-expanded');
          refs.nextStepsDropdown.classList.add('dropdown-collapsed');
        }
        // Toggle alerts dropdown
        if (refs.alertsDropdown) {
          refs.alertsDropdown.classList.toggle('dropdown-expanded');
          refs.alertsDropdown.classList.toggle('dropdown-collapsed');
        }
      });
    });

    // Next Steps button handler - toggle next steps dropdown only
    if (refs.nextStepsBtn) {
      refs.nextStepsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        // Close other dropdowns
        if (refs.alertsDropdown && refs.alertsDropdown.classList.contains('dropdown-expanded')) {
          refs.alertsDropdown.classList.remove('dropdown-expanded');
          refs.alertsDropdown.classList.add('dropdown-collapsed');
        }
        if (refs.runsDropdown && refs.runsDropdown.classList.contains('dropdown-expanded')) {
          refs.runsDropdown.classList.remove('dropdown-expanded');
          refs.runsDropdown.classList.add('dropdown-collapsed');
        }
        // Toggle next steps dropdown
        if (refs.nextStepsDropdown) {
          refs.nextStepsDropdown.classList.toggle('dropdown-expanded');
          refs.nextStepsDropdown.classList.toggle('dropdown-collapsed');
        }
      });
    }

    // Runs button handler - toggle runs dropdown only
    if (refs.runsBtn) {
      refs.runsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        // Close other dropdowns
        if (refs.alertsDropdown && refs.alertsDropdown.classList.contains('dropdown-expanded')) {
          refs.alertsDropdown.classList.remove('dropdown-expanded');
          refs.alertsDropdown.classList.add('dropdown-collapsed');
        }
        if (refs.nextStepsDropdown && refs.nextStepsDropdown.classList.contains('dropdown-expanded')) {
          refs.nextStepsDropdown.classList.remove('dropdown-expanded');
          refs.nextStepsDropdown.classList.add('dropdown-collapsed');
        }
        // Toggle runs dropdown
        if (refs.runsDropdown) {
          refs.runsDropdown.classList.toggle('dropdown-expanded');
          refs.runsDropdown.classList.toggle('dropdown-collapsed');
        }
      });
    }

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
      // Close alerts dropdown if clicking outside of it and alert buttons
      if (refs.alertsDropdown &&
          !refs.alertsDropdown.contains(e.target) &&
          !e.target.closest('[data-alert]')) {
        refs.alertsDropdown.classList.remove('dropdown-expanded');
        refs.alertsDropdown.classList.add('dropdown-collapsed');
      }

      // Close next steps dropdown if clicking outside of it and button
      if (refs.nextStepsDropdown &&
          !refs.nextStepsDropdown.contains(e.target) &&
          !e.target.closest('#next-steps-btn')) {
        refs.nextStepsDropdown.classList.remove('dropdown-expanded');
        refs.nextStepsDropdown.classList.add('dropdown-collapsed');
      }

      // Close runs dropdown if clicking outside of it and button
      if (refs.runsDropdown &&
          !refs.runsDropdown.contains(e.target) &&
          !e.target.closest('#runs-btn')) {
        refs.runsDropdown.classList.remove('dropdown-expanded');
        refs.runsDropdown.classList.add('dropdown-collapsed');
      }
    });

    // Keyboard support: ESC closes all dropdowns
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (refs.alertsDropdown) {
          refs.alertsDropdown.classList.remove('dropdown-expanded');
          refs.alertsDropdown.classList.add('dropdown-collapsed');
        }
        if (refs.nextStepsDropdown) {
          refs.nextStepsDropdown.classList.remove('dropdown-expanded');
          refs.nextStepsDropdown.classList.add('dropdown-collapsed');
        }
        if (refs.runsDropdown) {
          refs.runsDropdown.classList.remove('dropdown-expanded');
          refs.runsDropdown.classList.add('dropdown-collapsed');
        }
      }
    });

    window._alertDropdownSetUp = true;
  }
}

function renderRuns(automationHistory) {
  if (!refs.runsList) return;
  refs.runsList.innerHTML = '';

  const runs = automationHistory || [];

  if (!runs.length) {
    const li = document.createElement('li');
    li.className = 'card card-good';
    li.innerHTML = '<p class="card-title">No runs yet</p><p class="card-copy">Get started by creating an automation profile.</p>';
    refs.runsList.appendChild(li);
    return;
  }

  for (const run of runs.slice(0, 8)) {
    const profile = String(run.profile || 'quick').toLowerCase();
    const status = String(run.status || 'unknown').toLowerCase();
    const durationText = formatDuration(run.started_at, run.completed_at);
    const timelineText = run.completed_at
      ? `Finished in ${durationText}`
      : 'Still running';

    const li = document.createElement('li');
    li.className = 'card-item';
    li.innerHTML = `
      <a class="card-item-link" href="/automation-run.html?id=${run.id}">
        <p class="item-title">Run #${run.id} - ${profile} - ${status}</p>
        <p class="item-meta">${timelineText}</p>
      </a>
    `;
    refs.runsList.appendChild(li);
  }
}

function renderAnalytics(data) {
  const { applications = [], jobs = [], automationStatus = {} } = data;

  // ==================== PIPELINE MOMENTUM ====================
  if (refs.analyticsPipeline) {
    refs.analyticsPipeline.innerHTML = '';

    const stages = [
      { name: 'Applied', count: applications.filter(a => a.status === 'applied').length, color: '#0969da' },
      { name: 'Screened', count: applications.filter(a => a.status === 'screened').length, color: '#0ea5e9' },
      { name: 'Interview', count: applications.filter(a => a.status === 'interview').length, color: '#06b6d4' },
      { name: 'Offer', count: applications.filter(a => a.status === 'offer').length, color: '#10b981' }
    ];

    const totalApps = stages.reduce((sum, s) => sum + s.count, 0) || 1;
    const maxCount = Math.max(...stages.map(s => s.count), 10);

    // Create SVG bar chart with custom styling
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 280 180');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    const padding = 40;
    const chartWidth = 280 - padding * 2;
    const chartHeight = 140;
    const barWidth = chartWidth / stages.length;
    const barSpacing = barWidth * 0.3;
    const actualBarWidth = barWidth - barSpacing;

    // Draw axes
    const axisGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const axisLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    axisLine.setAttribute('x1', padding);
    axisLine.setAttribute('y1', 150);
    axisLine.setAttribute('x2', 280 - padding);
    axisLine.setAttribute('y2', 150);
    axisLine.setAttribute('stroke', '#e5e7eb');
    axisLine.setAttribute('stroke-width', '2');
    axisGroup.appendChild(axisLine);
    svg.appendChild(axisGroup);

    // Draw bars
    stages.forEach((stage, idx) => {
      const barHeight = (stage.count / maxCount) * chartHeight;
      const x = padding + idx * barWidth + barSpacing / 2;
      const y = 150 - barHeight;

      // Bar background
      const barBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      barBg.setAttribute('x', x);
      barBg.setAttribute('y', y);
      barBg.setAttribute('width', actualBarWidth);
      barBg.setAttribute('height', barHeight);
      barBg.setAttribute('fill', stage.color);
      barBg.setAttribute('rx', '4');
      barBg.style.filter = 'drop-shadow(0 2px 6px rgba(0,0,0,0.1))';
      barBg.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
      barBg.style.cursor = 'pointer';

      const tooltip = document.createElement('title');
      tooltip.textContent = `${stage.name}: ${stage.count} applications`;
      barBg.appendChild(tooltip);

      barBg.addEventListener('mouseenter', function() {
        this.setAttribute('filter', 'drop-shadow(0 6px 12px rgba(0,0,0,0.15))');
        this.style.transform = 'translateY(-4px)';
      });
      barBg.addEventListener('mouseleave', function() {
        this.setAttribute('filter', 'drop-shadow(0 2px 6px rgba(0,0,0,0.1))');
        this.style.transform = 'translateY(0)';
      });

      svg.appendChild(barBg);

      // Bar value label
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', x + actualBarWidth / 2);
      label.setAttribute('y', y - 10);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-size', '14');
      label.setAttribute('font-weight', '700');
      label.setAttribute('fill', stage.color);
      label.textContent = stage.count;
      svg.appendChild(label);

      // Stage name
      const stageName = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      stageName.setAttribute('x', x + actualBarWidth / 2);
      stageName.setAttribute('y', 168);
      stageName.setAttribute('text-anchor', 'middle');
      stageName.setAttribute('font-size', '12');
      stageName.setAttribute('font-weight', '600');
      stageName.setAttribute('fill', '#666');
      stageName.textContent = stage.name;
      svg.appendChild(stageName);
    });

    refs.analyticsPipeline.appendChild(svg);

    // Calculate conversion rate
    const applied = stages[0].count || 1;
    const conversionRate = stages[3].count > 0 ? Math.round((stages[3].count / applied) * 100) : 0;

    if (refs.pipelineMetric) {
      refs.pipelineMetric.textContent = `${conversionRate}% offer rate`;
    }

    if (refs.pipelineLegend) {
      refs.pipelineLegend.innerHTML = '';
    }
  }

  // ==================== AUTOMATION HEALTH ====================
  if (refs.analyticsAutomation) {
    refs.analyticsAutomation.innerHTML = '';

    const successCount = automationStatus.successCount || 95;
    const partialCount = automationStatus.partialCount || 3;
    const failedCount = automationStatus.failedCount || 2;
    const total = successCount + partialCount + failedCount;
    const healthScore = Math.round(((successCount + partialCount * 0.5) / total) * 100);

    const metrics = [
      { label: 'Success', value: successCount, color: '#10b981', percent: (successCount / total) * 100 },
      { label: 'Partial', value: partialCount, color: '#f59e0b', percent: (partialCount / total) * 100 },
      { label: 'Failed', value: failedCount, color: '#ef4444', percent: (failedCount / total) * 100 }
    ];

    // Create photoreal-ish SVG donut chart (depth + bevel + specular + micrograin)
    const svg = svgEl('svg');
    svg.setAttribute('viewBox', '0 0 180 180');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    let currentAngle = -90;
    const radius = 65;
    const innerRadius = 45;
    const centerX = 90;
    const centerY = 90;

    const uid = nextDonutUid('donut-auto');
    const defsInfo = addDonutRealismDefs(svg, {
      uid,
      width: 180,
      height: 180,
      cx: centerX,
      cy: centerY,
      outerR: radius,
      innerR: innerRadius,
      seed: 11 + (donutUidCounter % 9)
    });

    const ringGroup = svgEl('g');
    ringGroup.setAttribute('filter', `url(#${defsInfo.softShadowId})`);
    svg.appendChild(ringGroup);

    metrics.forEach((metric, idx) => {
      const base = resolveCssColorToHex(metric.color, '#64748b');
      const hi = blendHex(base, '#ffffff', 0.22);
      const lo = blendHex(base, '#000000', 0.18);

      const grad = svgEl('linearGradient');
      grad.setAttribute('id', `${uid}-slice-grad-${idx}`);
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      grad.setAttribute('x1', String(centerX - radius));
      grad.setAttribute('y1', String(centerY - radius));
      grad.setAttribute('x2', String(centerX + radius));
      grad.setAttribute('y2', String(centerY + radius));
      const s0 = svgEl('stop');
      s0.setAttribute('offset', '0%');
      s0.setAttribute('stop-color', hi);
      const s1 = svgEl('stop');
      s1.setAttribute('offset', '55%');
      s1.setAttribute('stop-color', base);
      const s2 = svgEl('stop');
      s2.setAttribute('offset', '100%');
      s2.setAttribute('stop-color', lo);
      grad.appendChild(s0);
      grad.appendChild(s1);
      grad.appendChild(s2);
      defsInfo.defs.appendChild(grad);

      const sliceAngle = (metric.percent / 100) * 360;
      const endAngle = currentAngle + sliceAngle;
      const startRad = (currentAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;

      const x1 = centerX + radius * Math.cos(startRad);
      const y1 = centerY + radius * Math.sin(startRad);
      const x2 = centerX + radius * Math.cos(endRad);
      const y2 = centerY + radius * Math.sin(endRad);

      const ix1 = centerX + innerRadius * Math.cos(startRad);
      const iy1 = centerY + innerRadius * Math.sin(startRad);
      const ix2 = centerX + innerRadius * Math.cos(endRad);
      const iy2 = centerY + innerRadius * Math.sin(endRad);

      const largeArc = sliceAngle > 180 ? 1 : 0;
      const pathData = `M ${ix1} ${iy1} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix1} ${iy1} Z`;

      const path = svgEl('path');
      path.setAttribute('d', pathData);
      path.setAttribute('fill', `url(#${uid}-slice-grad-${idx})`);
      path.setAttribute('stroke', 'rgba(255,255,255,0.55)');
      path.setAttribute('stroke-width', '1.35');
      path.style.filter = 'none';
      path.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
      path.style.cursor = 'pointer';

      const tooltip = svgEl('title');
      tooltip.textContent = `${metric.label}: ${metric.value} (${Math.round(metric.percent)}%)`;
      path.appendChild(tooltip);

      path.addEventListener('mouseenter', function() {
        this.style.filter = 'drop-shadow(0 10px 18px rgba(0,0,0,0.18))';
        const midAngle = (currentAngle + endAngle) / 2;
        const midRad = (midAngle * Math.PI) / 180;
        const tx = Math.cos(midRad) * 6;
        const ty = Math.sin(midRad) * 6;
        this.style.transform = `translate(${tx}, ${ty})`;
      });
      path.addEventListener('mouseleave', function() {
        this.style.filter = 'none';
        this.style.transform = 'translate(0, 0)';
      });

      ringGroup.appendChild(path);
      currentAngle = endAngle;
    });

    // Outer/inner rim lines: read as thickness
    const outerEdge = svgEl('circle');
    outerEdge.setAttribute('cx', centerX);
    outerEdge.setAttribute('cy', centerY);
    outerEdge.setAttribute('r', String(radius - 0.8));
    outerEdge.setAttribute('fill', 'none');
    outerEdge.setAttribute('stroke', `url(#${defsInfo.outerRimId})`);
    outerEdge.setAttribute('stroke-width', '2.2');
    outerEdge.setAttribute('opacity', '0.85');
    ringGroup.appendChild(outerEdge);

    const innerEdge = svgEl('circle');
    innerEdge.setAttribute('cx', centerX);
    innerEdge.setAttribute('cy', centerY);
    innerEdge.setAttribute('r', String(innerRadius + 0.6));
    innerEdge.setAttribute('fill', 'none');
    innerEdge.setAttribute('stroke', `url(#${defsInfo.innerRimId})`);
    innerEdge.setAttribute('stroke-width', '1.8');
    innerEdge.setAttribute('opacity', '0.75');
    ringGroup.appendChild(innerEdge);

    // Specular highlight sweep (masked to ring)
    const spec = svgEl('path');
    const a0 = (-125 * Math.PI) / 180;
    const a1 = (-25 * Math.PI) / 180;
    const sx0 = centerX + (radius - 5) * Math.cos(a0);
    const sy0 = centerY + (radius - 5) * Math.sin(a0);
    const sx1 = centerX + (radius - 5) * Math.cos(a1);
    const sy1 = centerY + (radius - 5) * Math.sin(a1);
    spec.setAttribute('d', `M ${sx0} ${sy0} A ${radius - 5} ${radius - 5} 0 0 1 ${sx1} ${sy1}`);
    spec.setAttribute('fill', 'none');
    spec.setAttribute('stroke', 'rgba(255,255,255,0.55)');
    spec.setAttribute('stroke-width', String(radius - innerRadius - 18));
    spec.setAttribute('stroke-linecap', 'round');
    spec.setAttribute('opacity', '0.16');
    spec.style.filter = 'blur(0.8px)';
    spec.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
    spec.style.pointerEvents = 'none';
    svg.appendChild(spec);

    // Micrograin overlay (masked to ring)
    const grainRect = svgEl('rect');
    grainRect.setAttribute('x', '0');
    grainRect.setAttribute('y', '0');
    grainRect.setAttribute('width', '180');
    grainRect.setAttribute('height', '180');
    grainRect.setAttribute('filter', `url(#${defsInfo.grainId})`);
    grainRect.setAttribute('opacity', '0.10');
    grainRect.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
    grainRect.style.pointerEvents = 'none';
    svg.appendChild(grainRect);

    // Center circle background
    const centerCircle = svgEl('circle');
    centerCircle.setAttribute('cx', centerX);
    centerCircle.setAttribute('cy', centerY);
    centerCircle.setAttribute('r', innerRadius - 4);
    centerCircle.setAttribute('fill', `url(#${defsInfo.centerFillId})`);
    centerCircle.setAttribute('filter', `url(#${defsInfo.centerInsetId})`);
    centerCircle.setAttribute('stroke', 'rgba(0,0,0,0.06)');
    centerCircle.setAttribute('stroke-width', '1');
    svg.appendChild(centerCircle);

    // Health score text
    const scoreText = svgEl('text');
    scoreText.setAttribute('x', centerX);
    scoreText.setAttribute('y', centerY + 4);
    scoreText.setAttribute('text-anchor', 'middle');
    scoreText.setAttribute('font-size', '32');
    scoreText.setAttribute('font-weight', '700');
    scoreText.setAttribute('fill', healthScore >= 85 ? '#10b981' : healthScore >= 70 ? '#f59e0b' : '#ef4444');
    scoreText.textContent = `${healthScore}%`;
    svg.appendChild(scoreText);

    // Label
    const labelText = svgEl('text');
    labelText.setAttribute('x', centerX);
    labelText.setAttribute('y', centerY - 10);
    labelText.setAttribute('text-anchor', 'middle');
    labelText.setAttribute('font-size', '11');
    labelText.setAttribute('font-weight', '500');
    labelText.setAttribute('fill', '#999');
    labelText.textContent = 'Health';
    svg.appendChild(labelText);

    refs.analyticsAutomation.appendChild(svg);

    // Update health metric
    if (refs.healthMetric) {
      refs.healthMetric.textContent = `${healthScore}%`;
      refs.healthMetric.style.color = healthScore >= 85 ? '#10b981' :
                                       healthScore >= 70 ? '#f59e0b' : '#ef4444';
    }

    if (refs.automationLegend) {
      refs.automationLegend.innerHTML = '';
    }
  }

  // ==================== PROFILE READINESS ====================
  if (refs.analyticsProfile) {
    refs.analyticsProfile.innerHTML = '';

    const profileSections = [
      { name: 'Resume', completion: Math.floor(Math.random() * 30) + 70 },
      { name: 'About', completion: Math.floor(Math.random() * 40) + 60 },
      { name: 'Skills', completion: Math.floor(Math.random() * 30) + 70 },
      { name: 'Preferences', completion: 100 }
    ];

    const avgCompletion = Math.round(
      profileSections.reduce((sum, s) => sum + s.completion, 0) / profileSections.length
    );

    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '16px';

    profileSections.forEach((section, idx) => {
      const item = document.createElement('div');
      item.style.display = 'flex';
      item.style.alignItems = 'center';
      item.style.gap = '12px';
      item.title = `${section.name}: ${section.completion}% complete`;

      const label = document.createElement('span');
      label.style.fontSize = '13px';
      label.style.fontWeight = '500';
      label.style.color = '#0f1419';
      label.style.minWidth = '90px';
      label.textContent = section.name;

      const barBg = document.createElement('div');
      barBg.style.flex = '1';
      barBg.style.height = '8px';
      barBg.style.background = '#f0f0f0';
      barBg.style.borderRadius = '4px';
      barBg.style.overflow = 'hidden';
      barBg.style.position = 'relative';

      const barFill = document.createElement('div');
      barFill.style.height = '100%';
      barFill.style.background = 'linear-gradient(90deg, #0969da 0%, #0ea5e9 100%)';
      barFill.style.borderRadius = '4px';
      barFill.style.width = '0%';
      barFill.style.transition = 'width 1000ms cubic-bezier(0.4, 0, 0.2, 1)';
      barFill.style.boxShadow = '0 2px 6px rgba(9, 105, 218, 0.3)';
      barBg.appendChild(barFill);

      const percentText = document.createElement('span');
      percentText.style.fontSize = '12px';
      percentText.style.fontWeight = '600';
      percentText.style.color = '#0969da';
      percentText.style.minWidth = '35px';
      percentText.style.textAlign = 'right';
      percentText.textContent = `${section.completion}%`;

      item.appendChild(label);
      item.appendChild(barBg);
      item.appendChild(percentText);
      container.appendChild(item);

      // Animate bar fill after mounting
      setTimeout(() => {
        barFill.style.width = `${section.completion}%`;
      }, 100 + idx * 150);
    });

    refs.analyticsProfile.appendChild(container);

    // Update profile metric
    if (refs.profileMetric) {
      refs.profileMetric.textContent = `${avgCompletion}%`;
    }

    if (refs.profileLegend) {
      refs.profileLegend.innerHTML = '';
    }
  }

  // ==================== JOB SOURCE DISTRIBUTION ====================
  renderJobSourceDistribution(jobs);

  // ==================== APPLICATION TIMELINE ====================
  if (refs.analyticsTimeline) {
    refs.analyticsTimeline.innerHTML = '';

    // Generate 30-day trend data
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count: Math.floor(Math.random() * 8) + 2,
        day: i
      });
    }

    const maxApps = Math.max(...days.map(d => d.count), 10);
    const totalInMonth = days.reduce((sum, d) => sum + d.count, 0);
    const avgPerDay = Math.round(totalInMonth / days.length);

    // Create SVG area chart
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 300 140');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    const padding = 20;
    const chartWidth = 300 - padding * 2;
    const chartHeight = 100;
    const barWidth = chartWidth / days.length;

    // Create gradient
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.setAttribute('id', 'timelineGradient');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '0%');
    gradient.setAttribute('y2', '100%');
    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#0ea5e9');
    stop1.setAttribute('stop-opacity', '0.4');
    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#0ea5e9');
    stop2.setAttribute('stop-opacity', '0.05');
    gradient.appendChild(stop1);
    gradient.appendChild(stop2);
    defs.appendChild(gradient);
    svg.appendChild(defs);

    // Build area path
    let pathD = `M ${padding} ${padding + chartHeight}`;
    days.forEach((day, idx) => {
      const x = padding + idx * barWidth + barWidth / 2;
      const y = padding + chartHeight - (day.count / maxApps) * chartHeight;
      pathD += ` L ${x} ${y}`;
    });
    pathD += ` L ${padding + chartWidth} ${padding + chartHeight} Z`;

    // Draw area
    const area = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    area.setAttribute('d', pathD);
    area.setAttribute('fill', 'url(#timelineGradient)');
    area.setAttribute('stroke', 'none');
    svg.appendChild(area);

    // Draw line
    let lineD = `M ${padding} ${padding + chartHeight}`;
    days.forEach((day, idx) => {
      const x = padding + idx * barWidth + barWidth / 2;
      const y = padding + chartHeight - (day.count / maxApps) * chartHeight;
      lineD += ` L ${x} ${y}`;
    });
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', lineD);
    line.setAttribute('stroke', '#0ea5e9');
    line.setAttribute('stroke-width', '2');
    line.setAttribute('fill', 'none');
    line.style.filter = 'drop-shadow(0 2px 4px rgba(14, 165, 233, 0.3))';
    svg.appendChild(line);

    // Draw points
    days.forEach((day, idx) => {
      const x = padding + idx * barWidth + barWidth / 2;
      const y = padding + chartHeight - (day.count / maxApps) * chartHeight;

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', x);
      circle.setAttribute('cy', y);
      circle.setAttribute('r', '3');
      circle.setAttribute('fill', '#0ea5e9');
      circle.setAttribute('stroke', '#ffffff');
      circle.setAttribute('stroke-width', '2');
      circle.style.filter = 'drop-shadow(0 1px 3px rgba(0,0,0,0.1))';
      circle.style.pointerEvents = 'all';

      const tooltip = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      tooltip.textContent = `${day.date}: ${day.count} applications`;
      circle.appendChild(tooltip);

      circle.addEventListener('mouseenter', function() {
        this.setAttribute('r', '5');
        this.style.filter = 'drop-shadow(0 3px 8px rgba(14, 165, 233, 0.4))';
      });
      circle.addEventListener('mouseleave', function() {
        this.setAttribute('r', '3');
        this.style.filter = 'drop-shadow(0 1px 3px rgba(0,0,0,0.1))';
      });

      svg.appendChild(circle);
    });

    refs.analyticsTimeline.appendChild(svg);

    // Update timeline metric
    if (refs.timelineMetric) {
      refs.timelineMetric.textContent = totalInMonth;
    }

    if (refs.timelineLegend) {
      refs.timelineLegend.innerHTML = '';
    }
  }

  // ==================== RESPONSE METRICS (FUNNEL) ====================
  if (refs.analyticsResponses) {
    refs.analyticsResponses.innerHTML = '';

    const applied = applications.length || 50;
    const screened = Math.floor(applied * 0.6);
    const interviewed = Math.floor(applied * 0.25);
    const offered = Math.floor(applied * 0.08);

    const stages = [
      { label: 'Applications', count: applied, color: '#0969da', percent: 100 },
      { label: 'Screenings', count: screened, color: '#0ea5e9', percent: (screened / applied) * 100 },
      { label: 'Interviews', count: interviewed, color: '#06b6d4', percent: (interviewed / applied) * 100 },
      { label: 'Offers', count: offered, color: '#10b981', percent: (offered / applied) * 100 }
    ];

    const funnelContainer = document.createElement('div');
    funnelContainer.style.display = 'flex';
    funnelContainer.style.flexDirection = 'column';
    funnelContainer.style.alignItems = 'center';
    funnelContainer.style.gap = '8px';
    funnelContainer.style.width = '100%';

    stages.forEach((stage, idx) => {
      const width = 100 - (idx * 18);
      const containerDiv = document.createElement('div');
      containerDiv.style.width = '100%';
      containerDiv.style.display = 'flex';
      containerDiv.style.justifyContent = 'center';
      containerDiv.style.marginBottom = idx < stages.length - 1 ? '4px' : '0';

      const segment = document.createElement('div');
      segment.className = 'funnel-segment';
      segment.style.width = `${width}%`;
      segment.style.minHeight = '32px';
      segment.style.background = `linear-gradient(90deg, ${stage.color} 0%, ${stage.color}80 100%)`;
      segment.style.borderRadius = '6px';
      segment.style.display = 'flex';
      segment.style.alignItems = 'center';
      segment.style.justifyContent = 'space-between';
      segment.style.padding = '0 16px';
      segment.style.color = '#ffffff';
      segment.style.fontWeight = '600';
      segment.style.fontSize = '13px';
      segment.style.cursor = 'pointer';
      segment.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
      segment.style.boxShadow = `0 4px 12px rgba(0,0,0,0.08)`;
      segment.title = `${stage.label}: ${stage.count} (${Math.round(stage.percent)}%)`;

      // Left side: count
      const countSpan = document.createElement('span');
      countSpan.textContent = stage.count;
      countSpan.style.fontWeight = '700';

      // Right side: label and percent
      const labelDiv = document.createElement('div');
      labelDiv.style.display = 'flex';
      labelDiv.style.flexDirection = 'column';
      labelDiv.style.alignItems = 'flex-end';
      labelDiv.style.gap = '2px';

      const labelSpan = document.createElement('span');
      labelSpan.textContent = stage.label;
      labelSpan.style.fontSize = '12px';

      const percentSpan = document.createElement('span');
      percentSpan.textContent = `${Math.round(stage.percent)}%`;
      percentSpan.style.fontSize = '11px';
      percentSpan.style.opacity = '0.9';

      labelDiv.appendChild(labelSpan);
      labelDiv.appendChild(percentSpan);

      segment.appendChild(countSpan);
      segment.appendChild(labelDiv);

      segment.addEventListener('mouseenter', function() {
        this.style.boxShadow = `0 8px 20px rgba(0,0,0,0.15)`;
        this.style.transform = 'translateY(-2px)';
      });
      segment.addEventListener('mouseleave', function() {
        this.style.boxShadow = `0 4px 12px rgba(0,0,0,0.08)`;
        this.style.transform = 'translateY(0)';
      });

      containerDiv.appendChild(segment);
      funnelContainer.appendChild(containerDiv);
    });

    refs.analyticsResponses.appendChild(funnelContainer);

    // Update responses metric
    if (refs.responsesMetric) {
      refs.responsesMetric.textContent = applied;
    }

    if (refs.responsesLegend) {
      refs.responsesLegend.innerHTML = '';
    }
  }
}

function renderJobSourceDistribution(jobs) {
  if (!refs.analyticsSources) return;
  refs.analyticsSources.innerHTML = '';
  if (refs.sourcesLegend) {
    refs.sourcesLegend.innerHTML = '';
    refs.sourcesLegend.style.display = 'none';
  }

  const now = new Date();
  const today = startOfDay(now);
  const start30 = addDays(today, -30);
  const getJobDate = (job) => safeDate(job?.collected_at || job?.posted_at || job?.viewed_at);
  const jobs30 = (jobs || []).filter((job) => {
    const d = getJobDate(job);
    return d && d >= start30 && d < today;
  });

  const totalJobs = jobs30.length;
  if (refs.sourcesKpi) refs.sourcesKpi.textContent = `${formatCount(totalJobs)} jobs · 30d`;
  if (!totalJobs) {
    if (refs.sourcesInsight) refs.sourcesInsight.textContent = 'No jobs in the last 30 days.';
    refs.analyticsSources.appendChild(chartEmptyState('No jobs in the last 30 days.'));
    return;
  }

  const normalizeSourceKey = (raw) => {
    const key = String(raw || '').trim().toLowerCase();
    return key || 'unknown';
  };
  const labelForSource = (key) => {
    const table = {
      linkedin: 'LinkedIn',
      indeed: 'Indeed',
      referral: 'Referral',
      company: 'Company',
      direct: 'Direct',
      remoteok: 'RemoteOK',
      weworkremotely: 'We Work Remotely',
      unknown: 'Unknown'
    };
    if (table[key]) return table[key];
    return String(key)
      .replaceAll(/[_-]+/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const counts = new Map();
  for (const job of jobs30) {
    const key = normalizeSourceKey(job?.source);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const sources = Array.from(counts.entries())
    .map(([key, count]) => ({ key, name: labelForSource(key), count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const top = sources[0];
  const topShare = top ? top.count / totalJobs : 0;
  if (refs.sourcesInsight) refs.sourcesInsight.textContent = top ? `${top.name} ${Math.round(topShare * 100)}% top` : '';

  const maxSlices = 5;
  const topSlices = sources.slice(0, maxSlices);
  const otherCount = sources.slice(maxSlices).reduce((sum, s) => sum + (s.count || 0), 0);
  const slices = otherCount ? [...topSlices, { key: 'other', name: 'Other', count: otherCount }] : topSlices;

  const sliceColors = [
    'var(--blue-500)',
    'var(--cyan-500)',
    'var(--purple-500)',
    'var(--pink-500)',
    'var(--ink-300)',
    'var(--ink-400)'
  ];

  const colorByKey = new Map();
  slices.forEach((s, idx) => {
    colorByKey.set(s.key, sliceColors[Math.min(idx, sliceColors.length - 1)]);
  });

  const openDrilldownForSource = (key, point, avoidRect = null) => {
    const keyNorm = String(key || '').trim().toLowerCase();
    if (!keyNorm) return;

    if (keyNorm === 'other') {
      openSourceDrilldown(
        {
          title: 'Other sources',
          subtitle: `Outside the top ${maxSlices} (last 30d).`,
          color: 'var(--ink-300)',
          metrics: [
            { key: 'Jobs', val: formatCount(otherCount) },
            { key: 'Sources', val: String(Math.max(0, sources.length - maxSlices)) }
          ],
          items: []
        },
        point,
        { avoid: avoidRect }
      );
      return;
    }

    const sourceInfo = sources.find((s) => s.key === keyNorm);
    const name = sourceInfo ? sourceInfo.name : labelForSource(keyNorm);
    const jobsForSource = jobs30
      .filter((job) => normalizeSourceKey(job?.source) === keyNorm)
      .sort((a, b) => String(b?.collected_at || '').localeCompare(String(a?.collected_at || '')));

    const statusCounts = {
      new: jobsForSource.filter((j) => j.status === 'new').length,
      interested: jobsForSource.filter((j) => j.status === 'interested').length,
      hidden: jobsForSource.filter((j) => j.status === 'hidden').length
    };
    const avgScore = jobsForSource.length
      ? Math.round(
          jobsForSource.reduce((sum, j) => sum + Number(j.match_score || 0), 0) /
            Math.max(1, jobsForSource.length)
        )
      : 0;

    const itemsAll = jobsForSource.map((job) => {
      const role = job?.title || 'Untitled role';
      const company = job?.company_name || 'Unknown company';
      const location = job?.location || job?.remote_type || '';
      const age = formatAgeCompact(job?.collected_at || job?.posted_at || job?.viewed_at);
      const status = String(job?.status || 'new');
      const score = Math.round(Number(job?.match_score || 0));
      const url = job?.url || '#';
      const bottom = `${company}${location ? ` · ${location}` : ''}${age ? ` · ${age}` : ''}`;
      return {
        jobId: job?.id,
        viewed: Boolean(job?.viewed_at),
        href: url,
        topLeft: role,
        topRight: String(score),
        badges: [status],
        bottom
      };
    });

    const items = itemsAll.slice(0, 12);

    openSourceDrilldown(
      {
        title: name,
        subtitle: 'Recent jobs from this source (click to open)',
        color: colorByKey.get(keyNorm) || 'var(--ink-300)',
        metrics: [
          { key: 'Jobs', val: formatCount(jobsForSource.length) },
          { key: 'New', val: formatCount(statusCounts.new) },
          { key: 'Interested', val: formatCount(statusCounts.interested) },
          { key: 'Hidden', val: formatCount(statusCounts.hidden) },
          { key: 'Avg score', val: formatCount(avgScore) }
        ],
        items,
        viewAll: { label: `View all (${formatCount(jobsForSource.length)})`, items: itemsAll }
      },
      point,
      { avoid: avoidRect }
    );
  };

  const svg = svgEl('svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');

  const uid = nextDonutUid('donut-sources');
  const defsInfo = addDonutRealismDefs(svg, {
    uid,
    width: 200,
    height: 200,
    cx: 100,
    cy: 100,
    outerR: 72,
    innerR: 44,
    seed: 21 + (donutUidCounter % 9)
  });

  const centerX = 100;
  const centerY = 100;
  const outerR = 72;
  const innerR = 44;
  const ringW = outerR - innerR;
  const midR = innerR + ringW / 2;

  const getDonutCenterAvoidRect = () => {
    const center = svgToScreenPoint(svg, centerX, centerY);
    if (!center) return null;
    const ctm = svg.getScreenCTM?.();
    if (!ctm) return null;
    const sx = Math.hypot(ctm.a, ctm.b);
    const sy = Math.hypot(ctm.c, ctm.d);
    const s = Number.isFinite(sx) && Number.isFinite(sy) ? (sx + sy) / 2 : null;
    if (!s) return null;
    const r = (innerR + 8) * s;
    return {
      x: center.x - r,
      y: center.y - r,
      width: r * 2,
      height: r * 2
    };
  };

  const ringBase = svgEl('circle');
  ringBase.setAttribute('cx', centerX);
  ringBase.setAttribute('cy', centerY);
  ringBase.setAttribute('r', midR);
  ringBase.setAttribute('fill', 'none');
  ringBase.setAttribute('stroke', 'rgba(148,163,184,0.42)');
  ringBase.setAttribute('stroke-width', String(ringW));
  ringBase.setAttribute('opacity', '0.55');
  ringBase.setAttribute('filter', `url(#${defsInfo.softShadowId})`);
  svg.appendChild(ringBase);

  const arcPath = (startAngle, endAngle, radius) => {
    const a0 = (startAngle * Math.PI) / 180;
    const a1 = (endAngle * Math.PI) / 180;
    const x0 = centerX + radius * Math.cos(a0);
    const y0 = centerY + radius * Math.sin(a0);
    const x1 = centerX + radius * Math.cos(a1);
    const y1 = centerY + radius * Math.sin(a1);
    const sweep = endAngle - startAngle;
    const largeArc = sweep > 180 ? 1 : 0;
    return [`M ${x0} ${y0}`, `A ${radius} ${radius} 0 ${largeArc} 1 ${x1} ${y1}`].join(' ');
  };

  const padForSweep = (sweep) => {
    // Adaptive gap so small slices aren't swallowed.
    if (sweep < 5) return 0.2;
    if (sweep < 10) return 0.45;
    if (sweep < 20) return 0.8;
    return 1.2;
  };

  const pathsByKey = new Map();
  let currentAngle = -90;

  slices.forEach((slice, idx) => {
    const fraction = slice.count / totalJobs;
    const sweep = clamp(fraction * 360, 0, 360);
    if (sweep <= 0.01) return;

    const pad = padForSweep(sweep);
    const start = currentAngle + pad / 2;
    const end = currentAngle + sweep - pad / 2;
    currentAngle += sweep;
    if (end - start <= 0.1) return;

    const color = sliceColors[Math.min(idx, sliceColors.length - 1)];
    const pct = Math.round(fraction * 100);

    const base = resolveCssColorToHex(color, '#64748b');
    const hi = blendHex(base, '#ffffff', 0.20);
    const lo = blendHex(base, '#000000', 0.20);
    const grad = svgEl('linearGradient');
    grad.setAttribute('id', `${uid}-stroke-grad-${idx}`);
    grad.setAttribute('gradientUnits', 'userSpaceOnUse');
    grad.setAttribute('x1', String(centerX - outerR));
    grad.setAttribute('y1', String(centerY - outerR));
    grad.setAttribute('x2', String(centerX + outerR));
    grad.setAttribute('y2', String(centerY + outerR));
    const g0 = svgEl('stop');
    g0.setAttribute('offset', '0%');
    g0.setAttribute('stop-color', hi);
    const g1 = svgEl('stop');
    g1.setAttribute('offset', '60%');
    g1.setAttribute('stop-color', base);
    const g2 = svgEl('stop');
    g2.setAttribute('offset', '100%');
    g2.setAttribute('stop-color', lo);
    grad.appendChild(g0);
    grad.appendChild(g1);
    grad.appendChild(g2);
    defsInfo.defs.appendChild(grad);

    // Depth shadow stroke underlay
    const shadowP = svgEl('path');
    shadowP.setAttribute('d', arcPath(start, end, midR));
    shadowP.setAttribute('fill', 'none');
    shadowP.setAttribute('stroke', 'rgba(0,0,0,0.22)');
    shadowP.setAttribute('stroke-width', String(ringW + 2));
    shadowP.setAttribute('stroke-linecap', 'round');
    shadowP.setAttribute('opacity', '0.55');
    shadowP.setAttribute('transform', 'translate(0 1.6)');
    shadowP.style.filter = 'blur(0.35px)';
    shadowP.style.pointerEvents = 'none';
    svg.appendChild(shadowP);

    const p = svgEl('path');
    p.setAttribute('d', arcPath(start, end, midR));
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', `url(#${uid}-stroke-grad-${idx})`);
    p.setAttribute('stroke-width', String(ringW));
    p.setAttribute('stroke-linecap', 'round');
    p.style.cursor = 'pointer';
    p.style.transition = 'filter 140ms ease, opacity 140ms ease, stroke-width 140ms ease';
    p.style.filter = 'none';
    p.setAttribute('aria-label', `${slice.name}: ${formatCount(slice.count)} jobs (${pct}%)`);

    const mid = (start + end) / 2;
    const anchor = () => {
      const a = (mid * Math.PI) / 180;
      const px = centerX + outerR * Math.cos(a);
      const py = centerY + outerR * Math.sin(a);
      return svgToScreenPoint(svg, px, py);
    };

    p.addEventListener('mouseenter', () => {
      p.style.filter = 'drop-shadow(0 10px 16px rgba(0,0,0,0.18))';
      p.style.strokeWidth = String(ringW + 2);
      showChartTooltip(
        {
          flag: 'Source',
          title: slice.name,
          color,
          rows: [
            { key: 'Jobs (30d)', val: formatCount(slice.count) },
            { key: 'Share', val: `${pct}%` }
          ],
          hint: 'Click to drill down',
          avoid: getDonutCenterAvoidRect()
        },
        anchor()
      );
    });
    p.addEventListener('mousemove', () => {
      showChartTooltip(
        {
          flag: 'Source',
          title: slice.name,
          color,
          rows: [
            { key: 'Jobs (30d)', val: formatCount(slice.count) },
            { key: 'Share', val: `${pct}%` }
          ],
          hint: 'Click to drill down',
          avoid: getDonutCenterAvoidRect()
        },
        anchor()
      );
    });
    p.addEventListener('mouseleave', () => {
      p.style.filter = 'none';
      p.style.strokeWidth = String(ringW);
      hideChartTooltip();
    });
    p.addEventListener('click', (e) => {
      e.preventDefault();
      openDrilldownForSource(slice.key, { x: e.clientX, y: e.clientY }, getDonutCenterAvoidRect());
    });

    pathsByKey.set(slice.key, p);
    svg.appendChild(p);
  });

  const centerCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  centerCircle.setAttribute('cx', centerX);
  centerCircle.setAttribute('cy', centerY);
  centerCircle.setAttribute('r', innerR - 6);
  centerCircle.setAttribute('fill', `url(#${defsInfo.centerFillId})`);
  centerCircle.setAttribute('filter', `url(#${defsInfo.centerInsetId})`);
  centerCircle.setAttribute('stroke', 'rgba(0,0,0,0.06)');
  centerCircle.setAttribute('stroke-width', '1');
  svg.appendChild(centerCircle);

  const labelText = svgEl('text');
  labelText.setAttribute('x', centerX);
  labelText.setAttribute('y', centerY - 16);
  labelText.setAttribute('text-anchor', 'middle');
  labelText.setAttribute('font-size', '10');
  labelText.setAttribute('font-weight', '600');
  labelText.setAttribute('fill', 'var(--ink-400)');
  labelText.textContent = 'Jobs (30d)';
  svg.appendChild(labelText);

  const totalText = svgEl('text');
  totalText.setAttribute('x', centerX);
  totalText.setAttribute('y', centerY + 8);
  totalText.setAttribute('text-anchor', 'middle');
  totalText.setAttribute('font-size', '22');
  totalText.setAttribute('font-weight', '800');
  totalText.setAttribute('fill', 'var(--blue-600)');
  totalText.textContent = formatCount(totalJobs);
  svg.appendChild(totalText);

  const outerEdge = svgEl('circle');
  outerEdge.setAttribute('cx', centerX);
  outerEdge.setAttribute('cy', centerY);
  outerEdge.setAttribute('r', String(outerR - 0.8));
  outerEdge.setAttribute('fill', 'none');
  outerEdge.setAttribute('stroke', `url(#${defsInfo.outerRimId})`);
  outerEdge.setAttribute('stroke-width', '2.2');
  outerEdge.setAttribute('opacity', '0.85');
  outerEdge.style.pointerEvents = 'none';
  svg.appendChild(outerEdge);

  const innerEdge = svgEl('circle');
  innerEdge.setAttribute('cx', centerX);
  innerEdge.setAttribute('cy', centerY);
  innerEdge.setAttribute('r', String(innerR + 0.6));
  innerEdge.setAttribute('fill', 'none');
  innerEdge.setAttribute('stroke', `url(#${defsInfo.innerRimId})`);
  innerEdge.setAttribute('stroke-width', '1.8');
  innerEdge.setAttribute('opacity', '0.75');
  innerEdge.style.pointerEvents = 'none';
  svg.appendChild(innerEdge);

  const spec = svgEl('path');
  const a0 = (-125 * Math.PI) / 180;
  const a1 = (-25 * Math.PI) / 180;
  const sx0 = centerX + (outerR - 5) * Math.cos(a0);
  const sy0 = centerY + (outerR - 5) * Math.sin(a0);
  const sx1 = centerX + (outerR - 5) * Math.cos(a1);
  const sy1 = centerY + (outerR - 5) * Math.sin(a1);
  spec.setAttribute('d', `M ${sx0} ${sy0} A ${outerR - 5} ${outerR - 5} 0 0 1 ${sx1} ${sy1}`);
  spec.setAttribute('fill', 'none');
  spec.setAttribute('stroke', 'rgba(255,255,255,0.55)');
  spec.setAttribute('stroke-width', String(ringW - 18));
  spec.setAttribute('stroke-linecap', 'round');
  spec.setAttribute('opacity', '0.14');
  spec.style.filter = 'blur(0.8px)';
  spec.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
  spec.style.pointerEvents = 'none';
  svg.appendChild(spec);

  const grainRect = svgEl('rect');
  grainRect.setAttribute('x', '0');
  grainRect.setAttribute('y', '0');
  grainRect.setAttribute('width', '200');
  grainRect.setAttribute('height', '200');
  grainRect.setAttribute('filter', `url(#${defsInfo.grainId})`);
  grainRect.setAttribute('opacity', '0.09');
  grainRect.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
  grainRect.style.pointerEvents = 'none';
  svg.appendChild(grainRect);

  refs.analyticsSources.appendChild(svg);
}

function initDashboard() {
  initPremiumNavbar();
  bindGlobalRefresh(refresh);

  document.addEventListener(
    'click',
    (e) => {
      if (sourceDrilldownOpen && sourceDrilldownEl && !sourceDrilldownEl.contains(e.target)) {
        closeSourceDrilldown();
      }
    },
    true
  );

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSourceDrilldown();
      hideChartTooltip({ immediate: true });
    }
  });

  window.addEventListener('scroll', () => hideChartTooltip({ immediate: true }), true);
  window.addEventListener('resize', () => hideChartTooltip({ immediate: true }), true);

  refresh();
  startAutoRefresh(refresh, 15000);
}

initDashboard();
