export const APP_STATUS_ORDER = [
  'lead',
  'researching',
  'applied',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'archived'
];

export const JOB_STATUS_ORDER = ['new', 'interested', 'applied', 'hidden', 'expired', 'archived'];

export async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed: ${response.status}`);
  }
  return response.json();
}

export function parseJson(value, fallback = null) {
  if (!value) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
}

export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function getAutomationProfileLabel(profile) {
  const normalized = String(profile || '').trim().toLowerCase();
  if (normalized === 'quick') return 'Quick Sync';
  if (normalized === 'full') return 'Full Automation';
  if (!normalized) return 'Automation';
  return `${normalized[0].toUpperCase()}${normalized.slice(1)} Automation`;
}

export function getAutomationStatusLabel(status) {
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'completed') return 'Completed';
  if (normalized === 'failed') return 'Failed';
  if (normalized === 'running') return 'Running';
  if (normalized === 'skipped') return 'Skipped';
  if (!normalized) return 'Unknown';
  return `${normalized[0].toUpperCase()}${normalized.slice(1)}`;
}

export function getAutomationStatusClass(status) {
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'completed') return 'status-good';
  if (normalized === 'failed') return 'status-danger';
  return '';
}

export function getAutomationCounts(run) {
  const summary = parseJson(run?.summary_json, {}) || {};
  return {
    completedSteps: Number(summary.completedSteps ?? 0),
    failedSteps: Number(summary.failedSteps ?? 0),
    skippedSteps: Number(summary.skippedSteps ?? 0)
  };
}

export function formatDuration(startValue, endValue) {
  if (!startValue || !endValue) return '-';
  const start = new Date(startValue);
  const end = new Date(endValue);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '-';
  const totalSeconds = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) return `${minutes}m ${seconds}s`;
  const hours = Math.floor(minutes / 60);
  const leftoverMinutes = minutes % 60;
  return `${hours}h ${leftoverMinutes}m`;
}

export function daysUntil(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const delta = date.getTime() - Date.now();
  return Math.ceil(delta / (1000 * 60 * 60 * 24));
}

export function ageInDays(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const delta = Date.now() - date.getTime();
  return Math.floor(delta / (1000 * 60 * 60 * 24));
}

export function activateNav(pageName) {
  document.querySelectorAll('[data-nav]').forEach((node) => {
    const active = node.getAttribute('data-nav') === pageName;
    node.classList.toggle('active', active);
  });
}

export function bindGlobalRefresh(handler) {
  const button = document.querySelector('#global-refresh-btn');
  if (!button) return;
  button.addEventListener('click', handler);
}

export function emptyState(message) {
  const li = document.createElement('li');
  li.className = 'card-item';
  li.innerHTML = `<div class="empty-state">${message}</div>`;
  return li;
}

export function createStatusSelect(currentStatus, statuses, onChange, className = 'input compact') {
  const select = document.createElement('select');
  select.className = className;
  for (const status of statuses) {
    const option = document.createElement('option');
    option.value = status;
    option.textContent = status;
    option.selected = status === currentStatus;
    select.appendChild(option);
  }
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

export async function setApplicationStatus(id, status) {
  await fetchJson(`/api/applications/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
}

export async function createApplication(payload) {
  return fetchJson('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function setJobStatus(id, status) {
  await fetchJson(`/api/jobs/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
}

export async function createApplicationFromJob(jobId, status = 'lead', jobStatus = 'interested') {
  return fetchJson(`/api/jobs/${jobId}/create-application`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, job_status: jobStatus })
  });
}

export async function markJobAsViewed(jobId) {
  try {
    await fetchJson(`/api/jobs/${jobId}/mark-viewed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    // Silently fail - viewed tracking is not critical
    console.warn('Failed to mark job as viewed:', error);
  }
}

const VIEWED_URLS_KEY = 'uca_viewed_urls_v1';

function normalizeViewedUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return null;
  try {
    const url = new URL(value, window.location.origin);
    url.hash = '';
    // Strip common tracking params to keep the key stable.
    const params = url.searchParams;
    for (const key of Array.from(params.keys())) {
      if (key.toLowerCase().startsWith('utm_')) params.delete(key);
    }
    // Normalize ordering.
    url.search = params.toString() ? `?${params.toString()}` : '';
    return url.toString();
  } catch {
    return value;
  }
}

function loadViewedUrlMap() {
  try {
    const raw = localStorage.getItem(VIEWED_URLS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveViewedUrlMap(map) {
  try {
    localStorage.setItem(VIEWED_URLS_KEY, JSON.stringify(map || {}));
  } catch {
    // ignore
  }
}

export function isUrlViewed(url) {
  const key = normalizeViewedUrl(url);
  if (!key) return false;
  const map = loadViewedUrlMap();
  return Boolean(map[key]);
}

export function markUrlAsViewed(url) {
  const key = normalizeViewedUrl(url);
  if (!key) return;
  const map = loadViewedUrlMap();
  if (map[key]) return;
  map[key] = new Date().toISOString();
  saveViewedUrlMap(map);
}

export async function createApplicationFromDraft(formKey, status = 'lead') {
  return fetchJson('/api/capture/create-application', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ formKey, status })
  });
}

export async function triggerAutomation(profile = 'quick') {
  return fetchJson('/api/automation/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profile })
  });
}

export function renderStageChips(container, applicationStatus = []) {
  container.innerHTML = '';
  for (const stage of applicationStatus) {
    const chip = document.createElement('span');
    chip.className = 'stage-chip';
    chip.textContent = `${stage.status}: ${stage.count}`;
    container.appendChild(chip);
  }
}

export function startAutoRefresh(handler, intervalMs = 15000) {
  const id = setInterval(handler, intervalMs);
  window.addEventListener('beforeunload', () => clearInterval(id));
  return id;
}

export function renderMissionFlow(config = {}) {
  const viewport = document.querySelector('.viewport');
  if (!viewport) return;
  viewport.classList.remove('has-mission-flow');
  const container = viewport.querySelector('.mission-flow');
  if (container) container.remove();
}

export function renderInsightList(container, insights = []) {
  if (!container) return;
  container.innerHTML = '';

  if (!Array.isArray(insights) || !insights.length) {
    container.appendChild(emptyState('No insights available yet.'));
    return;
  }

  for (const insight of insights.slice(0, 8)) {
    const li = document.createElement('li');
    li.className = `card-item insight-item${insight.tone ? ` tone-${insight.tone}` : ''}`;
    li.innerHTML = `
      <p class="item-title">${insight.title || 'Insight'}</p>
      <p class="item-meta">${insight.detail || ''}</p>
    `;
    if (insight.tag) {
      const tags = document.createElement('div');
      tags.className = 'item-tags';
      const span = document.createElement('span');
      span.className = `tag${insight.tone === 'danger' ? ' bad' : insight.tone === 'good' ? ' good' : ''}`;
      span.textContent = insight.tag;
      tags.appendChild(span);
      li.appendChild(tags);
    }
    container.appendChild(li);
  }
}

let giLightingInitialized = false;
let screenshotFreezeCount = 0;

function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function initGILighting() {
  if (giLightingInitialized) return;
  giLightingInitialized = true;

  // Touch-only devices: skip cursor-driven lighting.
  if (window.matchMedia?.('(hover: none)').matches || window.matchMedia?.('(pointer: coarse)').matches) {
    return;
  }

  const SURFACE_SELECTOR = [
    '.profile-dropdown',
    '.dropdown-menu',
    '.chart-tooltip',
    '.chart-detail-content',
    '.chart-drilldown',
    '.analytics-donut-chart',
    '.analytics-bar-chart',
    '.analytics-line-chart',
    '.analytics-progress-chart',
    '.analytics-funnel-chart',
    '.dash-mini-funnel',
    '.dash-mini-funnel-stage',
    '.funnel-stage',
    '.progress-track',
    '.header-icon',
    '.status-bar',
    '.status-bar-segment',
    '.sb-action-btn',
    '.sb-table-head',
    '.sb-table thead th',
    '.sb-row-link',
    '.sb-neo-icon',
    '.top-actions .btn',
    '.avatar-btn',
    // Depth utility system (dashboard and future pages)
    '.ux-shell',
    '.ux-recess',
    '.ux-well',
    '.ux-grid-connector',
    // Core app surfaces
    '.surface',
    // Dashboard etched surface cards — need per-element GI tracking for border gradient
    '.dash-card',
    '.dash-kpi',
    '.dash-kpi-strip',
    '.dash-perf-grid',
    '.dash-perf-main',
    '.dash-perf-mini',
    '.dash-perf-chartwrap',
    '.dash-mini-healthgrid',
    '.dash-pipeconv-left',
    '.dash-pipeconv-right',
    '.dash-chart-head',
    '.dash-perf-foot-item',
    '.dash-mini-healthcell',
    '.dash-pipeconv-row'
  ].join(', ');

  let surfaces = [];
  let lastPointer = { x: 0, y: 0 };
  let rafPending = false;
  let scanPending = false;
  let observer = null;

  const scanSurfaces = () => {
    scanPending = false;
    surfaces = Array.from(document.querySelectorAll(SURFACE_SELECTOR));
  };

  const scheduleScan = () => {
    if (scanPending) return;
    scanPending = true;
    requestAnimationFrame(scanSurfaces);
  };

  const update = () => {
    rafPending = false;
    if (screenshotFreezeCount > 0) return;
    const px = lastPointer.x;
    const py = lastPointer.y;
    for (const el of surfaces) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;

      // Only update elements near the viewport to keep this cheap.
      if (rect.bottom < -50 || rect.top > window.innerHeight + 50) continue;
      if (rect.right < -50 || rect.left > window.innerWidth + 50) continue;

      const nx = clamp01((px - rect.left) / rect.width);
      const ny = clamp01((py - rect.top) / rect.height);
      const x = Math.round(nx * 1000) / 10;
      const y = Math.round(ny * 1000) / 10;
      const xi = Math.round((100 - x) * 10) / 10;
      const yi = Math.round((100 - y) * 10) / 10;

      el.style.setProperty('--gi-x', `${x}%`);
      el.style.setProperty('--gi-y', `${y}%`);
      el.style.setProperty('--gi-xi', `${xi}%`);
      el.style.setProperty('--gi-yi', `${yi}%`);
    }

    // Also track on :root so the page surface background follows the cursor.
    const rvw = window.innerWidth  || document.documentElement.clientWidth;
    const rvh = window.innerHeight || document.documentElement.clientHeight;
    if (rvw && rvh) {
      const rx  = Math.round(clamp01(px / rvw)  * 1000) / 10;
      const ry  = Math.round(clamp01(py / rvh)  * 1000) / 10;
      const rxi = Math.round((100 - rx) * 10) / 10;
      const ryi = Math.round((100 - ry) * 10) / 10;
      // Global GI vars: any element that doesn't get per-element tracking
      // still reacts to cursor lighting via inherited custom properties.
      document.documentElement.style.setProperty('--gi-x', `${rx}%`);
      document.documentElement.style.setProperty('--gi-y', `${ry}%`);
      document.documentElement.style.setProperty('--gi-xi', `${rxi}%`);
      document.documentElement.style.setProperty('--gi-yi', `${ryi}%`);
      document.documentElement.style.setProperty('--gi-root-x',  `${rx}%`);
      document.documentElement.style.setProperty('--gi-root-y',  `${ry}%`);
      document.documentElement.style.setProperty('--gi-root-xi', `${rxi}%`);
      document.documentElement.style.setProperty('--gi-root-yi', `${ryi}%`);
    }
  };

  const onPointerMove = (e) => {
    if (screenshotFreezeCount > 0) return;
    lastPointer = { x: e.clientX, y: e.clientY };
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(update);
  };

  scanSurfaces();
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener('resize', scheduleScan, { passive: true });

  observer = new MutationObserver(scheduleScan);
  observer.observe(document.body, { childList: true, subtree: true });
}

/* Premium Navbar Features for White Lab Aesthetic */
export function initPremiumNavbar() {
  initScreenshotHotkey();

  const topbar = document.querySelector('.topbar');
  if (!topbar) return;

  // Update Active Nav Link
  updateActiveNavLink();
  window.addEventListener('hashchange', updateActiveNavLink);

  // Keyboard Shortcuts Hint on Refresh Button
  const refreshBtn = document.querySelector('#global-refresh-btn');
  if (refreshBtn) {
    refreshBtn.setAttribute('data-shortcut', '⌘R');
    // Add click handler
    refreshBtn.addEventListener('click', () => {
      location.reload();
    });
  }

  // Initialize Avatar Dropdown
  initAvatarDropdown();

  // Global status bar (non-dashboard pages).
  // Dashboard owns a richer status bar renderer; avoid double-binding.
  initStatusBar();

  // Initialize Command Palette (Cmd+K)
  initCommandPalette();

  // Initialize Context Menus (right-click)
  initContextMenus();

  // Cursor-driven lighting for metal/neumorphic materials
  initGILighting();
}

export function initStatusBar() {
  const bar = document.querySelector('#status-bar');
  if (!bar) return;
  if (document.body?.classList?.contains('page-dashboard')) return;

  const refs = {
    serverText: document.querySelector('#sb-server-text'),
    appsCount: document.querySelector('#sb-apps-count'),
    jobsCount: document.querySelector('#sb-jobs-count'),
    eventsCount: document.querySelector('#sb-events-count'),
    automationText: document.querySelector('#sb-automation-text'),
    refreshText: document.querySelector('#sb-refresh-text'),

    appsBtn: document.querySelector('#apps-btn'),
    jobsBtn: document.querySelector('#jobs-btn'),
    runsBtn: document.querySelector('#runs-btn'),
    eventsBtn: document.querySelector('#events-btn'),
    nextStepsBtn: document.querySelector('#next-steps-btn'),

    appsDropdown: document.querySelector('#apps-dropdown'),
    jobsDropdown: document.querySelector('#jobs-dropdown'),
    runsDropdown: document.querySelector('#runs-dropdown'),
    eventsDropdown: document.querySelector('#events-dropdown'),
    nextStepsDropdown: document.querySelector('#next-steps-dropdown'),
    alertsDropdown: document.querySelector('#alerts-dropdown'),

    appsRows: document.querySelector('#apps-rows'),
    jobsRows: document.querySelector('#jobs-rows'),
    runsRows: document.querySelector('#runs-rows'),
    eventsRows: document.querySelector('#events-rows'),
    nextStepsList: document.querySelector('#next-steps-list'),
    alertsList: document.querySelector('#alerts-list')
  };

  const dropdowns = [
    refs.appsDropdown,
    refs.jobsDropdown,
    refs.runsDropdown,
    refs.eventsDropdown,
    refs.nextStepsDropdown,
    refs.alertsDropdown
  ].filter(Boolean);

  const setDropdownOpen = (dropdownEl, open) => {
    if (!dropdownEl) return;
    dropdownEl.classList.toggle('dropdown-expanded', open);
    dropdownEl.classList.toggle('dropdown-collapsed', !open);
  };

  const isDropdownOpen = (dropdownEl) => dropdownEl?.classList?.contains('dropdown-expanded');

  const closeAll = (exceptEl = null) => {
    for (const el of dropdowns) {
      if (exceptEl && el === exceptEl) continue;
      setDropdownOpen(el, false);
    }
  };

  const renderEmptyRow = (tbody, message, colCount = 3) => {
    if (!tbody) return;
    tbody.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = colCount;
    td.textContent = message;
    td.style.color = 'var(--ink-400)';
    tr.appendChild(td);
    tbody.appendChild(tr);
  };

  const setCellLink = (cell, { href, text }) => {
    if (!cell) return;
    cell.innerHTML = '';
    const a = document.createElement('a');
    a.className = 'sb-row-link';
    a.href = href || '#';
    a.textContent = text || '';
    cell.appendChild(a);
  };

  const setRefreshedNow = () => {
    if (!refs.refreshText) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    refs.refreshText.textContent = `Refreshed ${hh}:${mm}:${ss}`;
  };

  const safeText = (node, value) => {
    if (!node) return;
    node.textContent = value;
  };

  const state = {
    loaded: {
      apps: false,
      jobs: false,
      events: false,
      runs: false,
      nextSteps: false,
      alerts: false
    }
  };

  const refreshTopline = async () => {
    safeText(refs.serverText, 'Checking…');
    try {
      const [summary, automationStatus] = await Promise.all([
        fetchJson('/api/summary'),
        fetchJson('/api/automation/status').catch(() => null)
      ]);
      safeText(refs.serverText, 'Online');
      if (refs.appsCount) refs.appsCount.textContent = String(summary?.applications ?? '--');
      if (refs.jobsCount) refs.jobsCount.textContent = String(summary?.jobs ?? '--');
      if (refs.eventsCount) refs.eventsCount.textContent = String(summary?.upcomingEvents ?? '--');

      if (refs.automationText) {
        const latest = automationStatus?.latestRun;
        if (automationStatus?.running && automationStatus?.activeRun) {
          refs.automationText.textContent = `Run #${automationStatus.activeRun.id ?? '?'} running`;
        } else if (latest?.status === 'completed') {
          refs.automationText.textContent = `Run #${latest.id} completed`;
        } else if (latest?.status === 'failed') {
          refs.automationText.textContent = `Run #${latest.id} failed`;
        } else if (latest) {
          refs.automationText.textContent = `Run #${latest.id} ${String(latest.status || 'unknown')}`;
        } else {
          refs.automationText.textContent = 'No runs yet';
        }
      }

      setRefreshedNow();
    } catch (err) {
      safeText(refs.serverText, 'Offline');
      setRefreshedNow();
    }
  };

  const loadApps = async () => {
    if (state.loaded.apps) return;
    state.loaded.apps = true;
    if (!refs.appsRows) return;
    try {
      const applications = await fetchJson('/api/applications?limit=20');
      refs.appsRows.innerHTML = '';
      const rows = Array.isArray(applications) ? applications : [];
      if (!rows.length) {
        renderEmptyRow(refs.appsRows, 'No applications yet.', 3);
        return;
      }
      for (const app of rows.slice(0, 12)) {
        const company = String(app.company_name || 'Application');
        const stage = String(app.status || '--');
        const age = ageInDays(app.applied_at || app.updated_at || app.created_at);
        const tr = document.createElement('tr');
        const tdCompany = document.createElement('td');
        setCellLink(tdCompany, { href: '/pipeline.html', text: company });
        const tdStage = document.createElement('td');
        tdStage.textContent = stage;
        const tdAge = document.createElement('td');
        tdAge.className = 'num';
        tdAge.textContent = age == null ? '--' : `${age}d`;
        tr.appendChild(tdCompany);
        tr.appendChild(tdStage);
        tr.appendChild(tdAge);
        refs.appsRows.appendChild(tr);
      }
    } catch {
      renderEmptyRow(refs.appsRows, 'Failed to load applications.', 3);
    }
  };

  const loadJobs = async () => {
    if (state.loaded.jobs) return;
    state.loaded.jobs = true;
    if (!refs.jobsRows) return;
    try {
      const jobs = await fetchJson('/api/jobs?limit=20');
      refs.jobsRows.innerHTML = '';
      const rows = Array.isArray(jobs) ? jobs : [];
      if (!rows.length) {
        renderEmptyRow(refs.jobsRows, 'No jobs yet.', 3);
        return;
      }
      for (const job of rows.slice(0, 12)) {
        const title = String(job.title || 'Job');
        const company = String(job.company_name || '--');
        const score = Number(job.match_score);
        const tr = document.createElement('tr');
        const tdTitle = document.createElement('td');
        setCellLink(tdTitle, { href: job.url ? String(job.url) : '/pipeline.html', text: title });
        const tdCompany = document.createElement('td');
        setCellLink(tdCompany, { href: '/pipeline.html', text: company });
        const tdScore = document.createElement('td');
        tdScore.className = 'num';
        tdScore.textContent = Number.isFinite(score) ? `${Math.round(score)}%` : '--';
        tr.appendChild(tdTitle);
        tr.appendChild(tdCompany);
        tr.appendChild(tdScore);
        refs.jobsRows.appendChild(tr);
      }
    } catch {
      renderEmptyRow(refs.jobsRows, 'Failed to load jobs.', 3);
    }
  };

  const loadEvents = async () => {
    if (state.loaded.events) return;
    state.loaded.events = true;
    if (!refs.eventsRows) return;
    try {
      const events = await fetchJson('/api/events?limit=30');
      refs.eventsRows.innerHTML = '';
      const rows = Array.isArray(events) ? events : [];
      const upcoming = rows
        .filter((ev) => String(ev.status || '') === 'pending')
        .slice(0, 12);
      if (!upcoming.length) {
        renderEmptyRow(refs.eventsRows, 'No upcoming events.', 3);
        return;
      }
      for (const ev of upcoming) {
        const title = String(ev.title || 'Event');
        const dateText = ev.event_date ? formatDate(ev.event_date) : '--';
        const delta = daysUntil(ev.event_date);
        const deltaText = delta == null ? '--' : delta <= 0 ? '0d' : `${delta}d`;
        const tr = document.createElement('tr');
        const tdTitle = document.createElement('td');
        setCellLink(tdTitle, { href: '/pipeline.html', text: title });
        const tdDate = document.createElement('td');
        tdDate.textContent = dateText;
        const tdIn = document.createElement('td');
        tdIn.className = 'num';
        tdIn.textContent = deltaText;
        tr.appendChild(tdTitle);
        tr.appendChild(tdDate);
        tr.appendChild(tdIn);
        refs.eventsRows.appendChild(tr);
      }
    } catch {
      renderEmptyRow(refs.eventsRows, 'Failed to load events.', 3);
    }
  };

  const loadRuns = async () => {
    if (state.loaded.runs) return;
    state.loaded.runs = true;
    if (!refs.runsRows) return;
    try {
      const runs = await fetchJson('/api/automation/history?limit=12');
      refs.runsRows.innerHTML = '';
      const rows = Array.isArray(runs) ? runs : [];
      if (!rows.length) {
        renderEmptyRow(refs.runsRows, 'No runs yet.', 4);
        return;
      }
      for (const run of rows.slice(0, 12)) {
        const tr = document.createElement('tr');
        const tdRun = document.createElement('td');
        setCellLink(tdRun, { href: `/automation-run.html?id=${run.id}`, text: `#${run.id}` });
        const tdProfile = document.createElement('td');
        tdProfile.textContent = String(run.profile || '--');
        const tdStatus = document.createElement('td');
        tdStatus.textContent = String(run.status || '--');
        const tdWhen = document.createElement('td');
        tdWhen.className = 'num';
        tdWhen.textContent = run.started_at ? formatDate(run.started_at) : '--';
        tr.appendChild(tdRun);
        tr.appendChild(tdProfile);
        tr.appendChild(tdStatus);
        tr.appendChild(tdWhen);
        refs.runsRows.appendChild(tr);
      }
    } catch {
      renderEmptyRow(refs.runsRows, 'Failed to load runs.', 4);
    }
  };

  const loadNextSteps = () => {
    if (state.loaded.nextSteps) return;
    state.loaded.nextSteps = true;
    if (!refs.nextStepsList) return;
    refs.nextStepsList.innerHTML = '';
    const li = document.createElement('li');
    li.className = 'card-item';
    li.innerHTML = `
      <a class="card-item-link" href="/dashboard.html">
        <p class="item-title">Open Command Dashboard</p>
        <p class="item-meta">Next steps and alerts are generated on the dashboard.</p>
      </a>
    `;
    refs.nextStepsList.appendChild(li);
  };

  const loadAlerts = () => {
    if (state.loaded.alerts) return;
    state.loaded.alerts = true;
    if (!refs.alertsList) return;
    refs.alertsList.innerHTML = '';
    const li = document.createElement('li');
    li.className = 'card-item';
    li.innerHTML = `
      <a class="card-item-link" href="/dashboard.html">
        <p class="item-title">View Alerts on Dashboard</p>
        <p class="item-meta">Automation and pipeline alerts are summarized there.</p>
      </a>
    `;
    refs.alertsList.appendChild(li);
  };

  const bindToggle = (btn, dropdown, onOpen) => {
    if (!btn || !dropdown) return;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const nextOpen = !isDropdownOpen(dropdown);
      closeAll(dropdown);
      setDropdownOpen(dropdown, nextOpen);
      if (nextOpen && typeof onOpen === 'function') onOpen();
    });
  };

  bindToggle(refs.appsBtn, refs.appsDropdown, loadApps);
  bindToggle(refs.jobsBtn, refs.jobsDropdown, loadJobs);
  bindToggle(refs.eventsBtn, refs.eventsDropdown, loadEvents);
  bindToggle(refs.runsBtn, refs.runsDropdown, loadRuns);
  bindToggle(refs.nextStepsBtn, refs.nextStepsDropdown, loadNextSteps);

  // Alerts dropdown is triggered by the neo icon cluster.
  const alertsHost = document.querySelector('#sb-alerts');
  if (alertsHost && refs.alertsDropdown) {
    alertsHost.addEventListener('click', (e) => {
      const icon = e.target?.closest?.('.sb-neo-icon');
      if (!icon) return;
      e.preventDefault();
      e.stopPropagation();
      const nextOpen = !isDropdownOpen(refs.alertsDropdown);
      closeAll(refs.alertsDropdown);
      setDropdownOpen(refs.alertsDropdown, nextOpen);
      if (nextOpen) loadAlerts();
    });
  }

  document.addEventListener(
    'click',
    (e) => {
      if (bar.contains(e.target)) return;
      closeAll();
    },
    true
  );

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  refreshTopline();
}

let screenshotHotkeyInitialized = false;
let hoverFreezeGuardsInitialized = false;
let hoverLockedElements = [];

function freezeScreenshotState(shouldFreeze) {
  const wasFrozen = screenshotFreezeCount > 0;
  if (shouldFreeze) screenshotFreezeCount++;
  else screenshotFreezeCount = Math.max(0, screenshotFreezeCount - 1);
  const isFrozen = screenshotFreezeCount > 0;

  if (document.body) document.body.classList.toggle('screenshot-freeze', isFrozen);

  if (!wasFrozen && isFrozen) {
    lockCurrentHoverChain();
    document.dispatchEvent(new CustomEvent('screenshot-freeze-start'));
  } else if (wasFrozen && !isFrozen) {
    unlockHoverChain();
    document.dispatchEvent(new CustomEvent('screenshot-freeze-end'));
  }
}

function lockCurrentHoverChain() {
  unlockHoverChain();
  if (!document.querySelectorAll) return;

  // Snapshot the current CSS :hover chain so CSS-only popovers/tooltips
  // can remain visible during the screen-share picker.
  const hovered = Array.from(document.querySelectorAll(':hover'))
    .filter((el) => el && el.nodeType === 1);

  hoverLockedElements = hovered
    .filter((el) => el !== document.documentElement && el !== document.body)
    .filter((el) => !el.hasAttribute('data-screenshot-hover-freeze'));

  for (const el of hoverLockedElements) {
    el.setAttribute('data-screenshot-hover-freeze', '1');
  }
}

function unlockHoverChain() {
  for (const el of hoverLockedElements) {
    try {
      el.removeAttribute('data-screenshot-hover-freeze');
    } catch {
      // ignore
    }
  }
  hoverLockedElements = [];
}

function initHoverFreezeGuards() {
  if (hoverFreezeGuardsInitialized) return;
  hoverFreezeGuardsInitialized = true;

  const shouldBlock = () => screenshotFreezeCount > 0;
  const blockIfFrozen = (e) => {
    if (!shouldBlock()) return;
    // Prevent hover-driven popovers/tooltips from closing or updating while
    // the screenshot picker is stealing focus / mouse position.
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
    if (typeof e.preventDefault === 'function') e.preventDefault();
  };

  const events = [
    'pointerleave',
    'pointerout',
    'pointermove',
    'mouseleave',
    'mouseout',
    'mousemove',
  ];

  for (const name of events) {
    document.addEventListener(name, blockIfFrozen, { capture: true });
  }
}

function initScreenshotHotkey() {
  if (screenshotHotkeyInitialized) return;
  screenshotHotkeyInitialized = true;

  initHoverFreezeGuards();

  document.addEventListener('keydown', async (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.repeat) return;

    const key = (e.key || '').toLowerCase();
    if (key !== 's') return;

    const active = document.activeElement;
    const isTypingTarget =
      active &&
      (active.matches?.('input, textarea, select') || active.isContentEditable);
    if (isTypingTarget) return;

    e.preventDefault();
    e.stopPropagation();

    try {
      freezeScreenshotState(true);
      await captureAndDownloadScreenshot();
    } catch (err) {
      console.warn('Screenshot failed:', err);
      alert('Screenshot capture failed (browser permission or unsupported).');
    } finally {
      freezeScreenshotState(false);
    }
  }, { capture: true });
}

async function captureAndDownloadScreenshot() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error('getDisplayMedia not supported');
  }

  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: 30, max: 60 },
    },
    audio: false,
  });

  try {
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) throw new Error('No video track');

    const video = document.createElement('video');
    video.playsInline = true;
    video.muted = true;
    video.srcObject = stream;

    await video.play();
    await new Promise((resolve) => {
      if (video.readyState >= 2) resolve();
      else video.addEventListener('loadeddata', resolve, { once: true });
    });

    // After the picker closes, wait before grabbing the frame.
    // This gives you time to select the tab and keeps hover/popovers frozen.
    await new Promise((resolve) => setTimeout(resolve, 10000));

    // Also wait for a fresh frame when supported.
    if (typeof video.requestVideoFrameCallback === 'function') {
      await new Promise((resolve) => video.requestVideoFrameCallback(() => resolve()));
    }

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas context');

    ctx.drawImage(video, 0, 0, width, height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    });

    const ts = new Date();
    const pad2 = (n) => String(n).padStart(2, '0');
    const filename = `screenshot-${ts.getFullYear()}${pad2(ts.getMonth() + 1)}${pad2(ts.getDate())}-${pad2(ts.getHours())}${pad2(ts.getMinutes())}${pad2(ts.getSeconds())}.png`;

    const url = URL.createObjectURL(blob);
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      URL.revokeObjectURL(url);
    }
  } finally {
    for (const track of stream.getTracks()) track.stop();
  }
}

function initAvatarDropdown() {
  const avatarDropdown = document.querySelector('.avatar-dropdown');
  const avatarBtn = document.querySelector('#avatar-toggle');
  const profileDropdown = document.querySelector('#profile-dropdown');

  if (!avatarBtn || !profileDropdown) return;

  // Toggle dropdown on button click
  avatarBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    avatarDropdown.classList.toggle('active');
    avatarBtn.classList.toggle('active');
  });

  // Close dropdown when clicking a link
  profileDropdown.querySelectorAll('.dropdown-item').forEach(item => {
    item.addEventListener('click', () => {
      avatarDropdown.classList.remove('active');
      avatarBtn.classList.remove('active');
    });
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!avatarDropdown.contains(e.target)) {
      avatarDropdown.classList.remove('active');
      avatarBtn.classList.remove('active');
    }
  });

  // Close dropdown on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      avatarDropdown.classList.remove('active');
      avatarBtn.classList.remove('active');
    }
  });
}

function updateActiveNavLink() {
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.nav-link');

  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    // Match if href matches current path or if we're on the default page
    const isActive = href && (
      currentPath.includes(href.replace('//', '/')) ||
      (currentPath === '/' && href === '/dashboard.html')
    );

    if (isActive) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

function initCommandPalette() {
  // Create command palette DOM if it doesn't exist
  if (!document.querySelector('.cmd-palette')) {
    const palette = document.createElement('div');
    palette.className = 'cmd-palette';
    palette.innerHTML = `
      <div class="cmd-palette-content">
        <input
          type="text"
          class="cmd-palette-input"
          placeholder="Type a command or search... (Esc to close)"
          aria-label="Search commands"
        />
        <div class="cmd-palette-results"></div>
      </div>
    `;
    document.body.appendChild(palette);
  }

  const paletteModal = document.querySelector('.cmd-palette');
  const input = document.querySelector('.cmd-palette-input');
  const results = document.querySelector('.cmd-palette-results');

  // Command definitions
  const commands = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', shortcut: '⌘D', action: () => window.location.href = '/dashboard.html' },
    { id: 'pipeline', label: 'Pipeline', icon: '🔄', shortcut: '⌘P', action: () => window.location.href = '/pipeline.html' },
    { id: 'capture', label: 'Capture', icon: '📸', shortcut: '⌘C', action: () => window.location.href = '/capture.html' },
    { id: 'automation', label: 'Automation', icon: '⚙️', shortcut: '⌘A', action: () => window.location.href = '/automation.html' },
    { id: 'profile', label: 'Profile', icon: '👤', shortcut: '⌘U', action: () => window.location.href = '/profile.html' },
    { id: 'docs', label: 'Documentation', icon: '📖', shortcut: '⌘H', action: () => window.location.href = '/docs.html' },
    { id: 'tinder', label: 'Tinder Mode (Immersive)', icon: '💅', shortcut: '⌘T', action: () => openTinderMode() },
    { id: 'refresh', label: 'Refresh Page', icon: '🔄', shortcut: '⌘R', action: () => window.location.reload() },
    { id: 'theme-toggle', label: 'Toggle Theme', icon: '🎨', shortcut: '⌘\\', action: () => toggleTheme() },
  ];

  function renderResults(query = '') {
    const filtered = query.length === 0
      ? commands
      : commands.filter(cmd =>
          cmd.label.toLowerCase().includes(query.toLowerCase()) ||
          cmd.id.toLowerCase().includes(query.toLowerCase())
        );

    results.innerHTML = filtered.length === 0
      ? '<div class="empty-state" style="padding: 40px 20px;"><div style="font-size: 2rem; margin-bottom: 12px;">❌</div><div class="empty-state-title">No commands found</div><div class="empty-state-copy">Try searching for a different command</div></div>'
      : filtered.map((cmd, idx) => `
          <button
            class="cmd-palette-item ${idx === 0 ? 'selected' : ''}"
            data-id="${cmd.id}"
            role="option"
          >
            <div class="cmd-palette-item-icon">${cmd.icon}</div>
            <div class="cmd-palette-item-label">${cmd.label}</div>
            <div class="cmd-palette-item-shortcut">${cmd.shortcut}</div>
          </button>
        `).join('');

    // Add click handlers to items
    results.querySelectorAll('.cmd-palette-item').forEach((item, idx) => {
      item.addEventListener('click', () => executeCommand(item.dataset.id));
      item.addEventListener('mouseenter', () => selectItem(idx));
    });
  }

  function selectItem(index) {
    const items = results.querySelectorAll('.cmd-palette-item');
    items.forEach((item, i) => {
      if (i === index) {
        item.classList.add('selected');
        item.scrollIntoView({ block: 'nearest' });
      } else {
        item.classList.remove('selected');
      }
    });
  }

  function executeCommand(commandId) {
    const command = commands.find(c => c.id === commandId);
    if (command) {
      closePalette();
      command.action();
    }
  }

  function openPalette() {
    paletteModal.classList.add('active');
    input.focus();
    renderResults();
  }

  function closePalette() {
    paletteModal.classList.remove('active');
    input.value = '';
  }

  // Keyboard navigation
  input.addEventListener('keydown', (e) => {
    const items = results.querySelectorAll('.cmd-palette-item');
    const selected = results.querySelector('.cmd-palette-item.selected');
    const selectedIndex = Array.from(items).indexOf(selected);

    if (e.key === 'Escape') {
      closePalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectItem(Math.min(selectedIndex + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectItem(Math.max(selectedIndex - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selected) {
        executeCommand(selected.dataset.id);
      }
    }
  });

  input.addEventListener('input', (e) => {
    renderResults(e.target.value);
  });

  // Close on outside click
  paletteModal.addEventListener('click', (e) => {
    if (e.target === paletteModal) {
      closePalette();
    }
  });

  // Global keyboard shortcut (Cmd+K or Ctrl+K)
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      paletteModal.classList.contains('active') ? closePalette() : openPalette();
    }
  });
}

function openTinderMode() {
  // Create or show Tinder mode shell
  let tinderShell = document.querySelector('.tinder-mode-shell');

  if (!tinderShell) {
    // Initialize Tinder job queue and state
    window.tinderState = {
      currentIndex: 0,
      saved: 0,
      promoted: 0,
      jobs: [
        { company: 'Acme Corp', title: 'Senior Product Designer', description: 'Join our design team to create beautiful, delightful user experiences. We\'re building the next generation of tools for creative professionals.\n\nRemote • San Francisco, CA • $150-180K', tags: ['Remote', 'Product', 'Design'] },
        { company: 'TechStart Inc', title: 'Full Stack Engineer', description: 'We\'re hiring talented engineers to build our AI-powered platform. Join a team of passionate builders working on cutting-edge technology.\n\nHybrid • New York, NY • $160-200K', tags: ['Hybrid', 'Backend', 'React'] },
        { company: 'Creative Studios', title: 'UX Researcher', description: 'Lead user research initiatives and shape the future of digital products. Work with cross-functional teams in a collaborative environment.\n\nRemote • Los Angeles, CA • $120-150K', tags: ['Remote', 'Research', 'UX'] },
        { company: 'DataFlow Systems', title: 'Data Engineer', description: 'Build scalable data infrastructure for our growing company. We process billions of data points daily and need talented engineers.\n\nOn-site • Seattle, WA • $140-180K', tags: ['On-site', 'Python', 'Data'] },
        { company: 'WaveApp Co', title: 'Product Manager', description: 'Own the product strategy and roadmap for our mobile app. Work closely with engineering and design to ship amazing features.\n\nRemote • Austin, TX • $130-170K', tags: ['Remote', 'Product', 'Mobile'] },
      ]
    };

    tinderShell = document.createElement('div');
    tinderShell.className = 'tinder-mode-shell';
    tinderShell.innerHTML = `
      <div class="tinder-mode-header">
        <div class="tinder-mode-title">⚡ Tinder Mode</div>
        <button class="tinder-mode-close" onclick="closeTinderMode()" title="Exit Tinder Mode (Esc)">✕</button>
      </div>
      <div class="tinder-mode-body">
        <div class="tinder-mode-controls">
          <div class="tinder-control-panel">
            <div class="tinder-control-title">Queue Insights</div>
            <div id="tinder-quick-stats" style="font-size: 0.85rem; color: rgba(255,255,255,0.7); line-height: 1.6;">
              <div>📊 Queue: <span id="tinder-queue-count">5</span> remaining</div>
              <div>✅ Saved: <span id="tinder-saved-count">0</span> this session</div>
              <div>★ Leads: <span id="tinder-promoted-count">0</span> promoted</div>
            </div>
          </div>
          <div class="tinder-control-panel">
            <div class="tinder-control-title">Shortcuts</div>
            <div style="font-size: 0.8rem; color: rgba(255,255,255,0.6); display: grid; gap: 4px;">
              <div>← Left: Skip</div>
              <div>→ Right: Save</div>
              <div>↑ Up: Lead+</div>
            </div>
          </div>
        </div>
        <div class="tinder-mode-canvas">
          <div class="tinder-card-stack">
            <div class="tinder-card" id="tinder-current-card">
              <div class="tinder-card-company">Acme Corp</div>
              <div class="tinder-card-title">Senior Product Designer</div>
              <div class="tinder-card-description">
                Join our design team to create beautiful, delightful user experiences. We\'re building the next generation of tools for creative professionals.
                <br><br>
                Remote • San Francisco, CA • $150-180K
              </div>
              <div class="tinder-card-tags">
                <span class="tinder-tag">Remote</span>
                <span class="tinder-tag">Product</span>
                <span class="tinder-tag">Design</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="tinder-mode-actions">
        <button class="tinder-action-btn tinder-action-skip" onclick="tinderSkip()">← SKIP</button>
        <button class="tinder-action-btn tinder-action-save" onclick="tinderSave()">→ SAVE</button>
        <button class="tinder-action-btn tinder-action-promote" onclick="tinderPromote()">↑ LEAD+</button>
      </div>
    `;
    document.body.appendChild(tinderShell);

    // Set up keyboard controls for Tinder mode
    setupTinderKeyboardControls();
  }

  document.body.classList.add('tinder-mode');
}

function setupTinderKeyboardControls() {
  // Remove existing listener to avoid duplicates
  if (window.tinderKeyHandler) {
    document.removeEventListener('keydown', window.tinderKeyHandler);
  }

  // Create handler function
  window.tinderKeyHandler = (e) => {
    if (!document.body.classList.contains('tinder-mode')) return;

    switch(e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        tinderSkip();
        break;
      case 'ArrowRight':
        e.preventDefault();
        tinderSave();
        break;
      case 'ArrowUp':
        e.preventDefault();
        tinderPromote();
        break;
    }
  };

  // Add new listener
  document.addEventListener('keydown', window.tinderKeyHandler);
}

function tinderKeyHandler(e) {
  if (!document.body.classList.contains('tinder-mode')) return;

  switch(e.key) {
    case 'ArrowLeft':
      e.preventDefault();
      tinderSkip();
      break;
    case 'ArrowRight':
      e.preventDefault();
      tinderSave();
      break;
    case 'ArrowUp':
      e.preventDefault();
      tinderPromote();
      break;
  }
}

function closeTinderMode() {
  document.body.classList.remove('tinder-mode');
  const tinderShell = document.querySelector('.tinder-mode-shell');
  if (tinderShell) {
    tinderShell.style.display = 'none';
  }
  // Remove keyboard handler when exiting Tinder mode
  if (window.tinderKeyHandler) {
    document.removeEventListener('keydown', window.tinderKeyHandler);
  }
}

function tinderSkip() {
  if (!window.tinderState || window.tinderState.currentIndex >= window.tinderState.jobs.length) {
    console.log('Queue complete!');
    return;
  }

  const card = document.querySelector('#tinder-current-card');
  if (card) {
    card.style.transition = 'all 300ms ease';
    card.style.transform = 'translateX(-150%) rotate(-15deg)';
    card.style.opacity = '0';

    setTimeout(() => {
      window.tinderState.currentIndex++;
      loadNextCard();
    }, 300);
  }
  console.log('⊘ Skipped');
}

function tinderSave() {
  if (!window.tinderState || window.tinderState.currentIndex >= window.tinderState.jobs.length) {
    console.log('Queue complete!');
    return;
  }

  window.tinderState.saved++;
  updateTinderStats();

  const card = document.querySelector('#tinder-current-card');
  if (card) {
    card.style.transition = 'all 300ms ease';
    card.style.transform = 'translateX(150%) rotate(15deg)';
    card.style.opacity = '0';

    setTimeout(() => {
      window.tinderState.currentIndex++;
      loadNextCard();
    }, 300);
  }
  console.log('✓ Saved');
}

function tinderPromote() {
  if (!window.tinderState || window.tinderState.currentIndex >= window.tinderState.jobs.length) {
    console.log('Queue complete!');
    return;
  }

  window.tinderState.promoted++;
  window.tinderState.saved++;
  updateTinderStats();

  const card = document.querySelector('#tinder-current-card');
  if (card) {
    card.style.transition = 'all 300ms ease';
    card.style.transform = 'translateY(-150%) scale(0.8)';
    card.style.opacity = '0';

    setTimeout(() => {
      window.tinderState.currentIndex++;
      loadNextCard();
    }, 300);
  }
  console.log('★ Promoted to Lead');
}

function loadNextCard() {
  if (!window.tinderState || window.tinderState.currentIndex >= window.tinderState.jobs.length) {
    // Queue is empty
    showEndScreen();
    return;
  }

  const job = window.tinderState.jobs[window.tinderState.currentIndex];
  const card = document.querySelector('#tinder-current-card');

  if (card) {
    card.innerHTML = `
      <div class="tinder-card-company">${job.company}</div>
      <div class="tinder-card-title">${job.title}</div>
      <div class="tinder-card-description">${job.description}</div>
      <div class="tinder-card-tags">
        ${job.tags.map(tag => `<span class="tinder-tag">${tag}</span>`).join('')}
      </div>
    `;

    // Reset animation styles
    card.style.transition = 'all 300ms ease';
    card.style.transform = 'translateX(0) rotate(0)';
    card.style.opacity = '1';
  }
}

function updateTinderStats() {
  const remaining = Math.max(0, window.tinderState.jobs.length - window.tinderState.currentIndex - 1);
  document.querySelector('#tinder-queue-count').textContent = remaining;
  document.querySelector('#tinder-saved-count').textContent = window.tinderState.saved;
  document.querySelector('#tinder-promoted-count').textContent = window.tinderState.promoted;
}

function showEndScreen() {
  const canvas = document.querySelector('.tinder-mode-canvas');
  if (canvas) {
    canvas.innerHTML = `
      <div style="text-align: center; color: #ffffff; display: flex; flex-direction: column; gap: 20px; align-items: center; justify-content: center; height: 100%;">
        <div style="font-size: 3rem;">🎉</div>
        <div style="font-size: 1.8rem; font-weight: 700;">Queue Complete!</div>
        <div style="font-size: 0.95rem; color: rgba(255,255,255,0.7);">
          <div>Saved: ${window.tinderState.saved}</div>
          <div>Promoted: ${window.tinderState.promoted}</div>
        </div>
        <button onclick="closeTinderMode()" style="margin-top: 20px; padding: 12px 24px; background: #0969da; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">Exit Tinder Mode</button>
      </div>
    `;
  }
}

// Exit Tinder mode with Esc key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('tinder-mode')) {
    closeTinderMode();
  }
});

function toggleTheme() {
  // Placeholder for theme toggle - can be expanded later
  alert('Theme toggle will be implemented soon!');
}

// ================================================
// NATIVE CONTEXT MENUS
// ================================================

export function initContextMenus() {
  // Create context menu DOM
  if (!document.querySelector('.context-menu')) {
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.id = 'global-context-menu';
    document.body.appendChild(menu);
  }

  // Global context menu handling
  document.addEventListener('contextmenu', (e) => {
    const target = e.target;

    // Job cards (pipeline, capture, etc)
    if (target.closest('.app-card')) {
      e.preventDefault();
      showJobCardContextMenu(e, target.closest('.app-card'));
    }
    // Text inputs and textareas
    else if (target.matches('input[type="text"], input[type="number"], textarea')) {
      e.preventDefault();
      showInputContextMenu(e, target);
    }
    // Links
    else if (target.closest('a')) {
      e.preventDefault();
      showLinkContextMenu(e, target.closest('a'));
    }
    // Buttons
    else if (target.closest('button')) {
      e.preventDefault();
      showButtonContextMenu(e, target.closest('button'));
    }
    // Settings tabs
    else if (target.closest('.settings-tab')) {
      e.preventDefault();
      showTabContextMenu(e, target.closest('.settings-tab'));
    }
    // Preference labels (checkboxes)
    else if (target.closest('.preference-label')) {
      e.preventDefault();
      showPreferenceContextMenu(e, target.closest('.preference-label'));
    }
    // Skill tags
    else if (target.closest('.preference-tag')) {
      e.preventDefault();
      showTagContextMenu(e, target.closest('.preference-tag'));
    }
    // Generic elements with class
    else if (target.closest('.panel, .card, .item')) {
      e.preventDefault();
      showGenericContextMenu(e, target);
    }
  });

  // Close context menu on click elsewhere
  document.addEventListener('click', () => closeContextMenu());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeContextMenu();
  });
}

function showJobCardContextMenu(e, card) {
  const menu = document.querySelector('#global-context-menu');
  const roleEl = card.querySelector('.app-role');
  const companyEl = card.querySelector('.app-company');
  const role = roleEl?.textContent?.trim() || 'Job';
  const company = companyEl?.textContent?.trim() || '';
  const jobTitle = company ? `${role} at ${company}` : role;
  const link = card.querySelector('a[target="_blank"]');

  const items = [
    { label: `📋 Copy "${jobTitle}"`, action: () => copyToClipboard(jobTitle) },
    { label: `💼 Copy Role`, action: () => copyToClipboard(role) },
    { label: `🏢 Copy Company`, action: () => copyToClipboard(company) },
  ];

  if (link?.href) {
    items.push({ divider: true });
    items.push({ label: `🔗 Open Job Link`, action: () => window.open(link.href, '_blank') });
    items.push({ label: `📋 Copy Link`, action: () => copyToClipboard(link.href) });
  }

  showContextMenu(menu, e.clientX, e.clientY, items);
}

function showInputContextMenu(e, input) {
  const menu = document.querySelector('#global-context-menu');
  const items = [];

  if (document.queryCommandSupported('cut')) {
    items.push({ label: '✂️ Cut', action: () => document.execCommand('cut') });
  }
  if (document.queryCommandSupported('copy')) {
    items.push({ label: '📋 Copy', action: () => document.execCommand('copy') });
  }
  if (document.queryCommandSupported('paste')) {
    items.push({ label: '📌 Paste', action: () => document.execCommand('paste') });
  }
  items.push({ divider: true });
  items.push({ label: '🔤 Select All', action: () => input.select() });

  if (input.value) {
    items.push({ label: '🗑️ Clear', action: () => { input.value = ''; input.dispatchEvent(new Event('input')); } });
  }

  showContextMenu(menu, e.clientX, e.clientY, items);
}

function showLinkContextMenu(e, link) {
  const menu = document.querySelector('#global-context-menu');
  const items = [
    { label: '🔗 Open Link', action: () => window.location.href = link.href },
    { label: '🗂️ Open in New Tab', action: () => window.open(link.href, '_blank') },
    { divider: true },
    { label: '📋 Copy Link', action: () => copyToClipboard(link.href) },
  ];
  showContextMenu(menu, e.clientX, e.clientY, items);
}

function showButtonContextMenu(e, button) {
  const menu = document.querySelector('#global-context-menu');
  const items = [];

  if (button.id) {
    items.push({ label: '📋 Copy ID', action: () => copyToClipboard(button.id) });
  }
  if (button.textContent) {
    items.push({ label: '📋 Copy Text', action: () => copyToClipboard(button.textContent.trim()) });
  }
  if (button.classList.length > 0) {
    items.push({ divider: true });
    items.push({ label: '♻️ Reset Style', action: () => button.className = button.className.split(' ').filter(c => c).join(' ') });
  }

  if (items.length > 0) {
    showContextMenu(menu, e.clientX, e.clientY, items);
  }
}

function showTabContextMenu(e, tab) {
  const menu = document.querySelector('#global-context-menu');
  const tabLabel = tab.querySelector('.tab-label')?.textContent || 'Tab';

  const items = [
    { label: `📋 Copy "${tabLabel}"`, action: () => copyToClipboard(tabLabel) },
  ];

  showContextMenu(menu, e.clientX, e.clientY, items);
}

function showPreferenceContextMenu(e, label) {
  const menu = document.querySelector('#global-context-menu');
  const input = label.querySelector('input[type="checkbox"]');
  const text = label.textContent.trim();

  const items = [
    { label: input.checked ? '✓ Uncheck' : '☐ Check', action: () => { input.checked = !input.checked; input.dispatchEvent(new Event('change')); } },
    { divider: true },
    { label: `📋 Copy "${text}"`, action: () => copyToClipboard(text) },
  ];

  showContextMenu(menu, e.clientX, e.clientY, items);
}

function showTagContextMenu(e, tag) {
  const menu = document.querySelector('#global-context-menu');
  const text = tag.textContent.trim().replace('✕', '').trim();

  const items = [
    { label: `📋 Copy "${text}"`, action: () => copyToClipboard(text) },
    { label: '🗑️ Remove Tag', action: () => tag.remove() },
  ];

  showContextMenu(menu, e.clientX, e.clientY, items);
}

function showGenericContextMenu(e, element) {
  const menu = document.querySelector('#global-context-menu');
  const items = [];

  if (element.textContent) {
    items.push({ label: '📋 Copy', action: () => copyToClipboard(element.textContent.trim()) });
  }
  if (element.id) {
    items.push({ label: '🏷️ Copy ID', action: () => copyToClipboard(element.id) });
  }

  if (items.length > 0) {
    showContextMenu(menu, e.clientX, e.clientY, items);
  }
}

function showContextMenu(menu, x, y, items) {
  menu.innerHTML = items
    .map((item, idx) => {
      if (item.divider) {
        return '<div class="context-menu-divider"></div>';
      }
      return `
        <button class="context-menu-item" data-index="${idx}">
          ${item.label}
        </button>
      `;
    })
    .join('');

  // Position the menu
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  menu.classList.add('active');

  // Add click handlers
  menu.querySelectorAll('.context-menu-item').forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      items[idx]?.action?.();
      closeContextMenu();
    });
  });

  // Adjust position if menu goes off-screen
  setTimeout(() => {
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menu.style.left = (x - rect.width) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
      menu.style.top = (y - rect.height) + 'px';
    }
  }, 0);
}

function closeContextMenu() {
  const menu = document.querySelector('#global-context-menu');
  if (menu) {
    menu.classList.remove('active');
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).catch(() => {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  });
}
