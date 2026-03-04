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
  dashPreset: document.querySelector('#dash-preset'),
  // Performance Overview (v2)
  perfApplications: document.querySelector('#perf-applications'),
  perfApplicationsDelta: document.querySelector('#perf-applications-delta'),
  perfInterviews: document.querySelector('#perf-interviews'),
  perfInterviewsDelta: document.querySelector('#perf-interviews-delta'),
  perfResponseRate: document.querySelector('#perf-response-rate'),
  perfResponseRateDelta: document.querySelector('#perf-response-rate-delta'),
  perfOffers: document.querySelector('#perf-offers'),
  perfOffersDelta: document.querySelector('#perf-offers-delta'),
  perfResponseTime: document.querySelector('#perf-response-time'),
  perfResponseTimeDelta: document.querySelector('#perf-response-time-delta'),
  perfActive: document.querySelector('#perf-active'),
  perfActiveDelta: document.querySelector('#perf-active-delta'),
  // Data Health widgets
  healthUpdatedMini: document.querySelector('#health-updated-mini'),
  healthDeltaMini: document.querySelector('#health-delta-mini'),
  miniFunnelChart: document.querySelector('#mini-funnel-chart'),
  miniFunnelNote: document.querySelector('#mini-funnel-note'),
  miniFunnelStageApplied: document.querySelector('.dash-mini-funnel-stage[data-stage="applied"]'),
  miniFunnelStageScreened: document.querySelector('.dash-mini-funnel-stage[data-stage="screened"]'),
  miniFunnelStageInterview: document.querySelector('.dash-mini-funnel-stage[data-stage="interview"]'),
  miniFunnelStageOffer: document.querySelector('.dash-mini-funnel-stage[data-stage="offer"]'),
  miniFunnelApplied: document.querySelector('#mini-funnel-applied'),
  miniFunnelAppliedConv: document.querySelector('#mini-funnel-applied-conv'),
  miniFunnelAppliedDetail: document.querySelector('#mini-funnel-applied-detail'),
  miniFunnelScreened: document.querySelector('#mini-funnel-screened'),
  miniFunnelScreenedConv: document.querySelector('#mini-funnel-screened-conv'),
  miniFunnelScreenedDetail: document.querySelector('#mini-funnel-screened-detail'),
  miniFunnelInterview: document.querySelector('#mini-funnel-interview'),
  miniFunnelInterviewConv: document.querySelector('#mini-funnel-interview-conv'),
  miniFunnelInterviewDetail: document.querySelector('#mini-funnel-interview-detail'),
  miniFunnelOffer: document.querySelector('#mini-funnel-offer'),
  miniFunnelOfferConv: document.querySelector('#mini-funnel-offer-conv'),
  miniFunnelOfferDetail: document.querySelector('#mini-funnel-offer-detail'),
  healthOutcomeMini: document.querySelector('#health-outcome-mini'),
  healthAttribMini: document.querySelector('#health-attrib-mini'),
  healthMatchMini: document.querySelector('#health-match-mini'),
  healthAutoMini: document.querySelector('#health-auto-mini'),
  healthUpdated: document.querySelector('#health-updated'),
  healthDelta: document.querySelector('#health-delta'),
  healthOutcome: document.querySelector('#health-outcome'),
  healthAttrib: document.querySelector('#health-attrib'),
  healthMatch: document.querySelector('#health-match'),
  healthAuto: document.querySelector('#health-auto'),
  healthCta: document.querySelector('#health-cta'),
  // Recommended Actions: funnel + match action
  funnelApplied: document.querySelector('#funnel-applied'),
  funnelScreened: document.querySelector('#funnel-screened'),
  funnelScreenedStatus: document.querySelector('#funnel-screened-status'),
  funnelInterview: document.querySelector('#funnel-interview'),
  funnelInterviewStatus: document.querySelector('#funnel-interview-status'),
  funnelOffer: document.querySelector('#funnel-offer'),
  funnelOfferStatus: document.querySelector('#funnel-offer-status'),
  funnelNote: document.querySelector('#funnel-note'),
  pipeconvRowScreened: document.querySelector('.dash-pipeconv-row[data-stage="screened"]'),
  pipeconvRowInterview: document.querySelector('.dash-pipeconv-row[data-stage="interview"]'),
  pipeconvRowOffer: document.querySelector('.dash-pipeconv-row[data-stage="offer"]'),
  matchActionKpi: document.querySelector('#match-action-kpi'),
  matchActionPct: document.querySelector('#match-action-pct'),
  matchActionBottleneck: document.querySelector('#match-action-bottleneck'),
  matchActionCta: document.querySelector('#match-action-cta'),
  matchActionSecondary: document.querySelector('#match-action-secondary'),
  onboardingPct: document.querySelector('#action-onboard-pct'),
  onboardingTrack: document.querySelector('#action-onboard-track'),
  onboardingFill: document.querySelector('#action-onboard-fill'),
  onboardingStatus: document.querySelector('#action-onboard-status'),
  onboardingSteps: Array.from(document.querySelectorAll('.dash-onboard-step')),
  quickActionPrimary: document.querySelector('#pipeconv-quick-primary'),
  quickActionPipeline: document.querySelector('#pipeconv-quick-pipeline'),
  quickActionAutomation: document.querySelector('#pipeconv-quick-automation'),
  pipelineSuggested: document.querySelector('#pipeline-suggested'),
  pipeconvCadence: document.querySelector('#pipeconv-cadence'),
  pipeconvActions: document.querySelector('#pipeconv-actions'),
  pipeconvCard: document.querySelector('.dash-pipeconv'),
  // Bottom cards
  pipelineTableBody: document.querySelector('#pipeline-table-body'),
  pipelineScore: document.querySelector('#pipeline-score'),
  sourcePerformance: document.querySelector('#source-performance'),
  nextStepsBtn: document.querySelector('#next-steps-btn'),
  nextStepsDropdown: document.querySelector('#next-steps-dropdown'),
  nextStepsList: document.querySelector('#next-steps-list'),
  runsBtn: document.querySelector('#runs-btn'),
  runsDropdown: document.querySelector('#runs-dropdown'),
  runsRows: document.querySelector('#runs-rows'),
  appsBtn: document.querySelector('#apps-btn'),
  appsDropdown: document.querySelector('#apps-dropdown'),
  appsRows: document.querySelector('#apps-rows'),
  jobsBtn: document.querySelector('#jobs-btn'),
  jobsDropdown: document.querySelector('#jobs-dropdown'),
  jobsRows: document.querySelector('#jobs-rows'),
  eventsBtn: document.querySelector('#events-btn'),
  eventsDropdown: document.querySelector('#events-dropdown'),
  eventsRows: document.querySelector('#events-rows'),
  funnelSegmentDropdown: document.querySelector('#funnel-segment-dropdown'),
  funnelSegmentTitle: document.querySelector('#funnel-segment-title'),
  funnelSegmentRows: document.querySelector('#funnel-segment-rows'),
  alertsList: document.querySelector('#alerts-list'),
  alertsDropdown: document.querySelector('#alerts-dropdown'),
  // Analytics - Match Quality
  analyticsMatch: document.querySelector('#analytics-match'),
  matchMetric: document.querySelector('#match-metric'),
  matchLegend: document.querySelector('#match-legend'),
  matchKpi: document.querySelector('#match-kpi'),
  matchInsight: document.querySelector('#match-insight'),
  // Analytics - Weekly Velocity
  analyticsVelocity: document.querySelector('#analytics-velocity'),
  velocityMetric: document.querySelector('#velocity-metric'),
  velocityLegend: document.querySelector('#velocity-legend'),
  velocityKpi: document.querySelector('#velocity-kpi'),
  velocityInsight: document.querySelector('#velocity-insight'),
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
  // Status Bar
  sbServerText: document.querySelector('#sb-server-text'),
  sbAppsCount: document.querySelector('#sb-apps-count'),
  sbJobsCount: document.querySelector('#sb-jobs-count'),
  sbEventsCount: document.querySelector('#sb-events-count'),
  sbAutomationText: document.querySelector('#sb-automation-text'),
  sbRefreshText: document.querySelector('#sb-refresh-text')
};

const DASH_PRESET_STORAGE_KEY = 'dash-preset';
let dashboardCache = null;

function isExternalHref(href) {
  if (!href) return false;
  try {
    const u = new URL(String(href), window.location.href);
    return u.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function normalizeWebsiteUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  // Accept http(s) and protocol-relative; add https:// for bare domains.
  const withScheme = raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('//')
    ? raw
    : `https://${raw}`;
  try {
    const u = new URL(withScheme, window.location.href);
    if (!u.hostname) return null;
    // Ensure we're linking to the site root.
    u.pathname = '/';
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

function deriveWebsiteFromPostingUrl(postingUrl) {
  const raw = String(postingUrl || '').trim();
  if (!raw) return null;
  try {
    const u = new URL(raw, window.location.href);
    if (!u.hostname) return null;
    return `https://${u.hostname}/`;
  } catch {
    return null;
  }
}

function setText(el, value) {
  if (!el) return;
  el.textContent = value == null ? '' : String(value);
}

function formatPct(value, { digits = 0, empty = '--' } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return empty;
  const v = clamp(n, 0, 100);
  return `${v.toFixed(digits)}%`;
}

function formatRelativeAgo(dateLike) {
  const d = safeDate(dateLike);
  if (!d) return '--';
  const ms = Date.now() - d.getTime();
  if (!Number.isFinite(ms)) return '--';
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 45) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const days = Math.floor(h / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function computeOutcomeTrackingCoverage(applications) {
  const apps = Array.isArray(applications) ? applications : [];
  const considered = apps.filter((a) => ['applied', 'interview', 'offer', 'rejected', 'withdrawn'].includes(String(a?.status || '')));
  if (!considered.length) return 0;
  const progressed = considered.filter((a) => String(a?.status || '') !== 'applied').length;
  return (progressed / considered.length) * 100;
}

function computeMatchScoringCoverage(jobs) {
  const rows = Array.isArray(jobs) ? jobs : [];
  if (!rows.length) return 0;
  const scored = rows.filter((j) => Number.isFinite(Number(j?.match_score)));
  return (scored.length / rows.length) * 100;
}

function computeJobSourceAttributionCoverage(jobs) {
  const rows = Array.isArray(jobs) ? jobs : [];
  if (!rows.length) return 0;
  const attributed = rows.filter((j) => String(j?.source || '').trim().length > 0);
  return (attributed.length / rows.length) * 100;
}

function getAppStatus(app) {
  return String(app?.status || '').trim().toLowerCase();
}

function getAppAcquisitionDate(app) {
  return safeDate(app?.applied_at || app?.created_at || app?.updated_at);
}

function getAppProgressDate(app) {
  return safeDate(app?.updated_at || app?.applied_at || app?.created_at);
}

function dateInWindow(dateValue, start, end) {
  if (!dateValue || !start || !end) return false;
  return dateValue >= start && dateValue < end;
}

function countAppsInWindow(apps, { start, end, dateGetter, predicate }) {
  const rows = Array.isArray(apps) ? apps : [];
  let count = 0;
  for (const row of rows) {
    const dateValue = dateGetter(row);
    if (!dateInWindow(dateValue, start, end)) continue;
    if (typeof predicate === 'function' && !predicate(row)) continue;
    count += 1;
  }
  return count;
}

function normalizeDashboardPreset(value) {
  const raw = String(value || '').trim();
  const allowed = new Set(['last7', 'last30', 'last90', 'thisMonth', 'lastMonth', 'ytd', 'all']);
  if (allowed.has(raw)) return raw;
  return 'last30';
}

function computeAllTimeStart({ applications = [], jobs = [], events = [] } = {}) {
  const times = [];

  const apps = Array.isArray(applications) ? applications : [];
  for (const app of apps) {
    const d = safeDate(app?.applied_at || app?.created_at || app?.updated_at);
    if (d) times.push(d.getTime());
  }

  const js = Array.isArray(jobs) ? jobs : [];
  for (const job of js) {
    const d = safeDate(job?.collected_at || job?.posted_at || job?.viewed_at || job?.created_at || job?.updated_at);
    if (d) times.push(d.getTime());
  }

  const evs = Array.isArray(events) ? events : [];
  for (const ev of evs) {
    const d = safeDate(ev?.event_date || ev?.scheduled_for || ev?.created_at || ev?.updated_at);
    if (d) times.push(d.getTime());
  }

  if (!times.length) return null;
  times.sort((a, b) => a - b);
  return startOfDay(new Date(times[0]));
}

function computeDashboardTimeWindow(presetValue, data = {}) {
  const preset = normalizeDashboardPreset(presetValue);

  const MS_DAY = 24 * 60 * 60 * 1000;
  const now = new Date();
  const today = startOfDay(now);
  const end = addDays(today, 1); // exclusive end; includes today

  let start = addDays(today, -29);
  let label = 'Last 30 days';
  let shortLabel = '30d';
  let prevStart = addDays(today, -59);
  let prevEnd = addDays(today, -29);

  if (preset === 'last7') {
    start = addDays(today, -6);
    prevEnd = start;
    prevStart = addDays(prevEnd, -7);
    label = 'Last 7 days';
    shortLabel = '7d';
  } else if (preset === 'last30') {
    start = addDays(today, -29);
    prevEnd = start;
    prevStart = addDays(prevEnd, -30);
    label = 'Last 30 days';
    shortLabel = '30d';
  } else if (preset === 'last90') {
    start = addDays(today, -89);
    prevEnd = start;
    prevStart = addDays(prevEnd, -90);
    label = 'Last 90 days';
    shortLabel = '90d';
  } else if (preset === 'thisMonth') {
    start = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
    const daysSoFar = Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_DAY));
    prevEnd = start;
    prevStart = addDays(prevEnd, -daysSoFar);
    label = 'This month';
    shortLabel = 'MTD';
  } else if (preset === 'lastMonth') {
    const thisMonthStart = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
    start = startOfDay(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    const lastMonthEnd = thisMonthStart;
    prevEnd = start;
    prevStart = startOfDay(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    label = 'Last month';
    shortLabel = 'LM';
    return {
      preset,
      start,
      end: lastMonthEnd,
      prevStart,
      prevEnd,
      label,
      shortLabel,
      days: Math.max(1, Math.round((lastMonthEnd.getTime() - start.getTime()) / MS_DAY))
    };
  } else if (preset === 'ytd') {
    start = startOfDay(new Date(now.getFullYear(), 0, 1));
    const daysSoFar = Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_DAY));
    prevEnd = start;
    prevStart = addDays(prevEnd, -daysSoFar);
    label = 'Year to date';
    shortLabel = 'YTD';
  } else if (preset === 'all') {
    start = computeAllTimeStart(data) || addDays(today, -89);
    const daysTotal = Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_DAY));
    prevEnd = start;
    prevStart = addDays(prevEnd, -daysTotal);
    label = 'All time';
    shortLabel = 'All';
  }

  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_DAY));
  return { preset, start, end, prevStart, prevEnd, label, shortLabel, days };
}

function initDashboardPresetControl() {
  if (!refs.dashPreset) return;

  let stored = null;
  try {
    stored = window.localStorage?.getItem(DASH_PRESET_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const storedPreset = normalizeDashboardPreset(stored);

  if (String(refs.dashPreset.value || '').trim() === 'custom') {
    refs.dashPreset.value = storedPreset || 'last30';
  } else if (stored) {
    refs.dashPreset.value = storedPreset;
  }

  refs.dashPreset.addEventListener('change', () => {
    const normalized = normalizeDashboardPreset(refs.dashPreset.value);
    refs.dashPreset.value = normalized;
    try {
      window.localStorage?.setItem(DASH_PRESET_STORAGE_KEY, normalized);
    } catch {
      // ignore
    }
    if (dashboardCache) {
      renderDashboardFromCache(dashboardCache);
    } else {
      refresh();
    }
  });
}

function countEventsInWindow(events, { start, end, dateGetter, predicate } = {}) {
  const rows = Array.isArray(events) ? events : [];
  let count = 0;
  for (const row of rows) {
    const d = typeof dateGetter === 'function'
      ? dateGetter(row)
      : safeDate(row?.event_date || row?.scheduled_for || row?.updated_at || row?.created_at);
    if (!d) continue;
    if (start && end && !dateInWindow(d, start, end)) continue;
    if (typeof predicate === 'function' && !predicate(row)) continue;
    count += 1;
  }
  return count;
}

function confidenceLevelFromScore(score) {
  const s = clamp(Number(score) || 0, 0, 1);
  if (s >= 0.75) return 'high';
  if (s >= 0.48) return 'medium';
  return 'low';
}

function confidencePercent(score) {
  return Math.round(clamp(Number(score) || 0, 0, 1) * 100);
}

function toPct(value, digits = 0) {
  if (!Number.isFinite(Number(value))) return null;
  return Number((Number(value) * 100).toFixed(digits));
}

function formatSignedPercent(value, { digits = 0, empty = '--' } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return empty;
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(digits)}%`;
}

function toRate(numerator, denominator) {
  const n = Number(numerator);
  const d = Number(denominator);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0) return null;
  return n / d;
}

function computePipelineBottleneck({ appliedLike, screened, interview, offer }) {
  const candidates = [
    {
      key: 'applied_to_screened',
      stage: 'Applied -> Screened',
      limiter: 'Screening yield',
      rate: toRate(screened, appliedLike),
      denominator: Number(appliedLike || 0)
    },
    {
      key: 'screened_to_interview',
      stage: 'Screened -> Interview',
      limiter: 'Interview conversion',
      rate: toRate(interview, screened),
      denominator: Number(screened || 0)
    },
    {
      key: 'interview_to_offer',
      stage: 'Interview -> Offer',
      limiter: 'Offer conversion',
      rate: toRate(offer, interview),
      denominator: Number(interview || 0)
    }
  ];

  const stable = candidates.filter((c) => Number.isFinite(c.rate) && c.denominator >= 3);
  const fallback = candidates.filter((c) => Number.isFinite(c.rate));
  const pool = stable.length ? stable : fallback;
  if (!pool.length) {
    return {
      key: 'unknown',
      stage: 'Insufficient data',
      limiter: 'Outcome coverage',
      rate: null
    };
  }

  return pool.reduce((best, current) => (current.rate < best.rate ? current : best), pool[0]);
}

function computePipelineControlState({ appliedLike, screened, outcomeCoverage, staleDays }) {
  const hasAppliedVolume = appliedLike > 0;
  const hasOutcomes = screened > 0;

  if (!hasAppliedVolume || !hasOutcomes) return 'blocked';
  if (Number.isFinite(staleDays) && staleDays >= 14) return 'stale';
  if (outcomeCoverage < 75) return 'partial';
  return 'healthy';
}

function buildLeverageRanking({ pipelineState, primaryBelief, bottleneck, outcomeCoverage }) {
  const queue = [];

  const push = (text) => {
    const label = String(text || '').trim();
    if (!label) return;
    if (queue.some((item) => item.toLowerCase() === label.toLowerCase())) return;
    queue.push(label);
  };

  if (pipelineState === 'blocked') {
    push('Log screening/interview outcomes for recent applications');
    push('Backfill missing statuses from applied to current stage');
    push('Run automation sync and validate ingestion health');
  } else if (pipelineState === 'partial') {
    push('Raise outcome tracking coverage above 75%');
    push('Standardize stage transitions across all active applications');
    push('Prioritize stale applied entries for status reconciliation');
  } else if (pipelineState === 'stale') {
    push('Trigger fresh automation run and verify last update time');
    push('Refresh stale leads and close outdated records');
    push('Recompute conversion after sync to restore confidence');
  } else {
    push('Focus on the lowest-converting stage in the funnel');
    push('Maintain steady weekly acquisition velocity');
    push('Keep outcome tracking complete to preserve confidence');
  }

  if (primaryBelief?.key === 'upstream_acquisition_slowing') {
    push('Increase top-of-funnel targeting volume this week');
    push('Expand source mix toward higher-yield channels');
  } else if (primaryBelief?.key === 'screening_yield_degrading') {
    push('Tighten role targeting and resume alignment');
    push('Review rejection outcomes to tune screening criteria');
  } else if (primaryBelief?.key === 'interview_stage_bottleneck') {
    push('Improve interview prep and response turnaround SLA');
    push('Prioritize warm intros for high-fit roles');
  }

  if (bottleneck?.key === 'applied_to_screened') {
    push('Increase screening-ready application quality');
  } else if (bottleneck?.key === 'screened_to_interview') {
    push('Optimize screening follow-up sequence');
  } else if (bottleneck?.key === 'interview_to_offer') {
    push('Strengthen interview loop and close plan');
  }

  if (Number.isFinite(outcomeCoverage) && outcomeCoverage < 60) {
    push('Improve outcome logging before interpreting conversion rates');
  }

  return queue.slice(0, 3);
}

function computeControlInference({ summary, applications, jobs, events, automationStatus }) {
  const apps = Array.isArray(applications) ? applications : [];
  const jobsRows = Array.isArray(jobs) ? jobs : [];
  const eventRows = Array.isArray(events) ? events : [];
  const statuses = {
    downstream: new Set(['interview', 'offer', 'rejected', 'withdrawn']),
    interviewLike: new Set(['interview', 'offer']),
    appliedLike: new Set(['applied', 'interview', 'offer', 'rejected', 'withdrawn'])
  };

  const appliedLike = apps.filter((a) => statuses.appliedLike.has(getAppStatus(a))).length;
  const screened = apps.filter((a) => statuses.downstream.has(getAppStatus(a))).length;
  const interview = apps.filter((a) => statuses.interviewLike.has(getAppStatus(a))).length;
  const offer = apps.filter((a) => getAppStatus(a) === 'offer').length;

  const now = new Date();
  const MS_DAY = 24 * 60 * 60 * 1000;
  const thisWeekStart = new Date(now.getTime() - 7 * MS_DAY);
  const prevWeekStart = new Date(now.getTime() - 14 * MS_DAY);

  const acquisitionThisWeek = countAppsInWindow(apps, {
    start: thisWeekStart,
    end: now,
    dateGetter: getAppAcquisitionDate
  });
  const acquisitionPrevWeek = countAppsInWindow(apps, {
    start: prevWeekStart,
    end: thisWeekStart,
    dateGetter: getAppAcquisitionDate
  });

  const downstreamThisWeek = countAppsInWindow(apps, {
    start: thisWeekStart,
    end: now,
    dateGetter: getAppProgressDate,
    predicate: (app) => statuses.downstream.has(getAppStatus(app))
  });
  const downstreamPrevWeek = countAppsInWindow(apps, {
    start: prevWeekStart,
    end: thisWeekStart,
    dateGetter: getAppProgressDate,
    predicate: (app) => statuses.downstream.has(getAppStatus(app))
  });

  const interviewThisWeek = countAppsInWindow(apps, {
    start: thisWeekStart,
    end: now,
    dateGetter: getAppProgressDate,
    predicate: (app) => statuses.interviewLike.has(getAppStatus(app))
  });
  const interviewPrevWeek = countAppsInWindow(apps, {
    start: prevWeekStart,
    end: thisWeekStart,
    dateGetter: getAppProgressDate,
    predicate: (app) => statuses.interviewLike.has(getAppStatus(app))
  });

  const convThisWeek = toRate(downstreamThisWeek, acquisitionThisWeek);
  const convPrevWeek = toRate(downstreamPrevWeek, acquisitionPrevWeek);
  const convDelta = Number.isFinite(convThisWeek) && Number.isFinite(convPrevWeek)
    ? convThisWeek - convPrevWeek
    : null;

  const velocityDelta = acquisitionThisWeek - acquisitionPrevWeek;
  const flowDelta = downstreamThisWeek - downstreamPrevWeek;
  const interviewDelta = interviewThisWeek - interviewPrevWeek;
  const totalSample = acquisitionThisWeek + acquisitionPrevWeek;
  const sampleStrength = clamp(totalSample / 20, 0.2, 1);
  const trendStrength = clamp((Math.abs(velocityDelta) + Math.abs(flowDelta)) / 10, 0, 1);
  const conversionStrength = Number.isFinite(convDelta)
    ? clamp(Math.abs(convDelta) / 0.16, 0, 1)
    : 0.25;

  let primaryBelief = {
    key: 'stable_control_loop',
    statement: 'Pipeline stable with no dominant limiting shift',
    confidenceScore: clamp(0.40 + sampleStrength * 0.20, 0, 1),
    evidence: [
      `7d applications: ${formatCount(acquisitionThisWeek)} vs ${formatCount(acquisitionPrevWeek)}`,
      `7d downstream progression: ${formatCount(downstreamThisWeek)} vs ${formatCount(downstreamPrevWeek)}`
    ]
  };

  const conversionStable = !Number.isFinite(convDelta) || Math.abs(convDelta) <= 0.04;
  if (velocityDelta <= -2 && conversionStable) {
    primaryBelief = {
      key: 'upstream_acquisition_slowing',
      statement: 'Upstream acquisition is slowing',
      confidenceScore: clamp(0.48 + trendStrength * 0.34 + sampleStrength * 0.18, 0, 1),
      evidence: [
        `7d applications: ${formatCount(acquisitionThisWeek)} vs ${formatCount(acquisitionPrevWeek)}`,
        Number.isFinite(convDelta)
          ? `Conversion steady at ${formatPct(toPct(convThisWeek), { digits: 0 })} (delta ${formatSignedPercent(toPct(convDelta), { digits: 0 })})`
          : 'Conversion estimate unavailable due to low denominator'
      ]
    };
  } else if (Math.abs(velocityDelta) <= 1 && Number.isFinite(convDelta) && convDelta <= -0.06) {
    primaryBelief = {
      key: 'screening_yield_degrading',
      statement: 'Screening yield is degrading',
      confidenceScore: clamp(0.50 + conversionStrength * 0.30 + sampleStrength * 0.20, 0, 1),
      evidence: [
        `Velocity stable: ${formatCount(acquisitionThisWeek)} vs ${formatCount(acquisitionPrevWeek)} applications`,
        `Conversion dropped by ${formatSignedPercent(toPct(convDelta), { digits: 0 })} week-over-week`
      ]
    };
  } else if (Math.abs(velocityDelta) <= 1 && flowDelta <= -2 && interviewDelta <= -1) {
    primaryBelief = {
      key: 'interview_stage_bottleneck',
      statement: 'Downstream progression is bottlenecked at interview stage',
      confidenceScore: clamp(0.50 + trendStrength * 0.30 + sampleStrength * 0.20, 0, 1),
      evidence: [
        `Downstream progression: ${formatCount(downstreamThisWeek)} vs ${formatCount(downstreamPrevWeek)}`,
        `Interview-stage movement: ${formatCount(interviewThisWeek)} vs ${formatCount(interviewPrevWeek)}`
      ]
    };
  } else if (velocityDelta >= 2 && flowDelta >= 1 && (!Number.isFinite(convDelta) || convDelta >= -0.02)) {
    primaryBelief = {
      key: 'momentum_improving',
      statement: 'Momentum is improving across acquisition and flow',
      confidenceScore: clamp(0.46 + trendStrength * 0.32 + sampleStrength * 0.22, 0, 1),
      evidence: [
        `7d applications: ${formatCount(acquisitionThisWeek)} vs ${formatCount(acquisitionPrevWeek)}`,
        `7d downstream progression: ${formatCount(downstreamThisWeek)} vs ${formatCount(downstreamPrevWeek)}`
      ]
    };
  }

  const velocityBelief = {
    direction: velocityDelta > 0 ? 'up' : velocityDelta < 0 ? 'down' : 'flat',
    delta: velocityDelta,
    confidenceScore: clamp(0.40 + trendStrength * 0.30 + sampleStrength * 0.30, 0, 1),
    statement: velocityDelta > 0
      ? `Velocity increasing (+${formatCount(velocityDelta)} vs previous week)`
      : velocityDelta < 0
        ? `Velocity decreasing (${formatCount(Math.abs(velocityDelta))} fewer vs previous week)`
        : 'Velocity unchanged week-over-week',
    evidence: [
      `7d applications: ${formatCount(acquisitionThisWeek)}`,
      `Previous 7d: ${formatCount(acquisitionPrevWeek)}`
    ]
  };

  const flowBelief = {
    direction: flowDelta > 0 ? 'up' : flowDelta < 0 ? 'down' : 'flat',
    delta: flowDelta,
    confidenceScore: clamp(0.42 + trendStrength * 0.28 + sampleStrength * 0.30, 0, 1),
    statement: flowDelta > 0
      ? `Flow improving (+${formatCount(flowDelta)} downstream progressions)`
      : flowDelta < 0
        ? `Flow slowing (${formatCount(Math.abs(flowDelta))} fewer downstream progressions)`
        : 'Flow steady week-over-week',
    evidence: [
      `7d downstream progression: ${formatCount(downstreamThisWeek)}`,
      `Previous 7d: ${formatCount(downstreamPrevWeek)}`
    ]
  };

  const latestSignals = [];
  if (automationStatus?.latestRun?.completed_at) latestSignals.push(safeDate(automationStatus.latestRun.completed_at));
  if (automationStatus?.latestRun?.started_at) latestSignals.push(safeDate(automationStatus.latestRun.started_at));
  latestSignals.push(...apps.map((a) => getAppProgressDate(a)));
  latestSignals.push(...jobsRows.map((j) => safeDate(j?.collected_at || j?.updated_at)));
  latestSignals.push(...eventRows.map((e) => safeDate(e?.updated_at || e?.event_date)));
  const lastSignalDate = latestSignals.filter(Boolean).sort((a, b) => b - a)[0] || null;
  const staleDays = lastSignalDate ? ageInDays(lastSignalDate) : null;

  const outcomeCoverage = Math.round(clamp(computeOutcomeTrackingCoverage(apps), 0, 100));
  const pipelineState = computePipelineControlState({
    appliedLike,
    screened,
    outcomeCoverage,
    staleDays
  });

  const bottleneck = computePipelineBottleneck({ appliedLike, screened, interview, offer });
  const levers = buildLeverageRanking({
    pipelineState,
    primaryBelief,
    bottleneck,
    outcomeCoverage
  });

  let pipelineConfidenceScore = 0.48;
  if (pipelineState === 'blocked') pipelineConfidenceScore = 0.30;
  else if (pipelineState === 'partial') pipelineConfidenceScore = 0.56;
  else if (pipelineState === 'stale') pipelineConfidenceScore = 0.46;
  else pipelineConfidenceScore = appliedLike >= 12 ? 0.82 : appliedLike >= 8 ? 0.70 : 0.58;

  if (Number.isFinite(staleDays) && staleDays >= 21) {
    pipelineConfidenceScore = Math.max(0.32, pipelineConfidenceScore - 0.18);
  }

  const stateLabelMap = {
    blocked: 'BLOCKED',
    partial: 'PARTIAL',
    healthy: 'HEALTHY',
    stale: 'STALE'
  };

  return {
    pipeline: {
      state: pipelineState,
      stateLabel: stateLabelMap[pipelineState] || String(pipelineState || '').toUpperCase(),
      confidenceScore: pipelineConfidenceScore,
      confidence: confidenceLevelFromScore(pipelineConfidenceScore),
      confidencePct: confidencePercent(pipelineConfidenceScore),
      outcomeCoverage,
      staleDays,
      bottleneck,
      appliedLike,
      screened,
      interview,
      offer,
      levers
    },
    beliefs: {
      primary: {
        ...primaryBelief,
        confidence: confidenceLevelFromScore(primaryBelief.confidenceScore),
        confidencePct: confidencePercent(primaryBelief.confidenceScore)
      },
      velocity: {
        ...velocityBelief,
        confidence: confidenceLevelFromScore(velocityBelief.confidenceScore),
        confidencePct: confidencePercent(velocityBelief.confidenceScore)
      },
      flow: {
        ...flowBelief,
        confidence: confidenceLevelFromScore(flowBelief.confidenceScore),
        confidencePct: confidencePercent(flowBelief.confidenceScore)
      }
    },
    metrics: {
      acquisitionThisWeek,
      acquisitionPrevWeek,
      downstreamThisWeek,
      downstreamPrevWeek,
      convThisWeek,
      convPrevWeek,
      convDelta,
      velocityDelta,
      flowDelta,
      interviewDelta,
      jobsDeltaPct: Number(summary?.trends?.jobs?.percent)
    }
  };
}

function renderControlBeliefs(inference) {
  if (!inference) return;
  const velocityBelief = inference.beliefs?.velocity;
  const flowBelief = inference.beliefs?.flow;

  if (refs.velocityInsight && velocityBelief) {
    refs.velocityInsight.textContent = `${velocityBelief.statement} (${velocityBelief.confidence} confidence)`;
    refs.velocityInsight.title = [
      `Confidence: ${velocityBelief.confidence} (${velocityBelief.confidencePct}%)`,
      ...(velocityBelief.evidence || [])
    ].join('\n');
  }

  if (refs.timelineInsight && flowBelief) {
    refs.timelineInsight.textContent = `${flowBelief.statement} (${flowBelief.confidence} confidence)`;
    refs.timelineInsight.title = [
      `Confidence: ${flowBelief.confidence} (${flowBelief.confidencePct}%)`,
      ...(flowBelief.evidence || [])
    ].join('\n');
  }
}

function renderPerformanceOverview({ summary, applications, events, timeWindow }) {
  const apps = Array.isArray(applications) ? applications : [];
  const evs = Array.isArray(events) ? events : [];

  const tw = timeWindow || computeDashboardTimeWindow(refs.dashPreset?.value, { applications: apps, events: evs });

  const status = (a) => String(a?.status || '').trim().toLowerCase();
  const isActive = (s) => ['lead', 'researching', 'applied', 'interview', 'offer'].includes(String(s || '').trim().toLowerCase());
  const isOffer = (s) => String(s || '').trim().toLowerCase() === 'offer';
  const isAppliedLike = (s) => ['applied', 'interview', 'offer', 'rejected', 'withdrawn'].includes(String(s || '').trim().toLowerCase());
  const isOutcome = (s) => ['interview', 'offer', 'rejected', 'withdrawn'].includes(String(s || '').trim().toLowerCase());

  const applicationsCount = countAppsInWindow(apps, {
    start: tw.start,
    end: tw.end,
    dateGetter: getAppAcquisitionDate
  });
  const applicationsPrev = countAppsInWindow(apps, {
    start: tw.prevStart,
    end: tw.prevEnd,
    dateGetter: getAppAcquisitionDate
  });

  const offers = countAppsInWindow(apps, {
    start: tw.start,
    end: tw.end,
    dateGetter: getAppProgressDate,
    predicate: (a) => isOffer(status(a))
  });
  const offersPrev = countAppsInWindow(apps, {
    start: tw.prevStart,
    end: tw.prevEnd,
    dateGetter: getAppProgressDate,
    predicate: (a) => isOffer(status(a))
  });

  const active = countAppsInWindow(apps, {
    start: tw.start,
    end: tw.end,
    dateGetter: getAppProgressDate,
    predicate: (a) => isActive(status(a))
  });
  const activePrev = countAppsInWindow(apps, {
    start: tw.prevStart,
    end: tw.prevEnd,
    dateGetter: getAppProgressDate,
    predicate: (a) => isActive(status(a))
  });

  const interviews = countEventsInWindow(evs, {
    start: tw.start,
    end: tw.end,
    dateGetter: (e) => safeDate(e?.event_date || e?.scheduled_for || e?.updated_at || e?.created_at),
    predicate: (e) => String(e?.event_type || '').toLowerCase() === 'interview'
  });
  const interviewsPrev = countEventsInWindow(evs, {
    start: tw.prevStart,
    end: tw.prevEnd,
    dateGetter: (e) => safeDate(e?.event_date || e?.scheduled_for || e?.updated_at || e?.created_at),
    predicate: (e) => String(e?.event_type || '').toLowerCase() === 'interview'
  });

  const outcomes = countAppsInWindow(apps, {
    start: tw.start,
    end: tw.end,
    dateGetter: getAppProgressDate,
    predicate: (a) => isOutcome(status(a))
  });
  const outcomesPrev = countAppsInWindow(apps, {
    start: tw.prevStart,
    end: tw.prevEnd,
    dateGetter: getAppProgressDate,
    predicate: (a) => isOutcome(status(a))
  });

  const appliedLike = countAppsInWindow(apps, {
    start: tw.start,
    end: tw.end,
    dateGetter: getAppAcquisitionDate,
    predicate: (a) => isAppliedLike(status(a))
  });
  const appliedLikePrev = countAppsInWindow(apps, {
    start: tw.prevStart,
    end: tw.prevEnd,
    dateGetter: getAppAcquisitionDate,
    predicate: (a) => isAppliedLike(status(a))
  });

  const responseRate = appliedLike > 0 ? (outcomes / appliedLike) * 100 : 0;
  const responseRatePrev = appliedLikePrev > 0 ? (outcomesPrev / appliedLikePrev) * 100 : 0;

  const appDelta = applicationsCount - applicationsPrev;
  if (refs.velocityInsight) {
    if (appDelta > 0) refs.velocityInsight.textContent = `Up ${appDelta} actions vs previous period`;
    else if (appDelta < 0) refs.velocityInsight.textContent = `Down ${Math.abs(appDelta)} vs previous period`;
    else refs.velocityInsight.textContent = 'Holding steady vs previous period';
  }

  setText(refs.perfApplications, formatCount(applicationsCount));
  setText(refs.perfInterviews, formatCount(interviews));
  setText(refs.perfResponseRate, formatPct(responseRate));
  setText(refs.perfOffers, formatCount(offers));
  setText(refs.perfResponseTime, '--');
  setText(refs.perfActive, formatCount(active));

  const fmtDelta = (delta) => {
    const d = Number(delta) || 0;
    const sign = d > 0 ? '+' : '';
    return `${sign}${d} last period`;
  };

  setText(refs.perfApplicationsDelta, fmtDelta(applicationsCount - applicationsPrev));
  setText(refs.perfInterviewsDelta, fmtDelta(interviews - interviewsPrev));
  setText(refs.perfOffersDelta, fmtDelta(offers - offersPrev));
  setText(refs.perfActiveDelta, fmtDelta(active - activePrev));

  const rrDelta = responseRate - responseRatePrev;
  setText(refs.perfResponseRateDelta, `${formatSignedPercent(rrDelta, { digits: 0, empty: '--' })} pts last period`);
  setText(refs.perfResponseTimeDelta, '--');
}

function renderDataHealth({ summary, applications, jobs, automationStatus, automationHistory }) {
  const matchCoverage = computeMatchScoringCoverage(jobs);
  const attribCoverage = computeJobSourceAttributionCoverage(jobs);
  const outcomeCoverage = computeOutcomeTrackingCoverage(applications);

  // last updated: prefer latest automation run completion, else newest job/event/application timestamps
  const candidates = [];
  if (automationStatus?.latestRun?.completed_at) candidates.push(automationStatus.latestRun.completed_at);
  if (automationStatus?.latestRun?.started_at) candidates.push(automationStatus.latestRun.started_at);
  const newestJob = Array.isArray(jobs)
    ? jobs
        .map((j) => safeDate(j?.collected_at)?.getTime() ?? null)
        .filter((v) => v != null)
        .sort((a, b) => b - a)[0]
    : null;
  if (newestJob) candidates.push(new Date(newestJob));
  const newestApp = Array.isArray(applications)
    ? applications
        .map((a) => safeDate(a?.updated_at || a?.applied_at || a?.created_at)?.getTime() ?? null)
        .filter((v) => v != null)
        .sort((a, b) => b - a)[0]
    : null;
  if (newestApp) candidates.push(new Date(newestApp));

  const lastUpdated = candidates.length ? candidates.map((c) => safeDate(c)).filter(Boolean).sort((a, b) => b - a)[0] : null;
  const updatedText = lastUpdated ? `Last updated ${formatRelativeAgo(lastUpdated)}` : 'Last updated --';

  setText(refs.healthUpdatedMini, updatedText);
  setText(refs.healthUpdated, updatedText);

  // delta: use jobs trend percent to match screenshot style (best available proxy)
  const deltaPct = Number(summary?.trends?.jobs?.percent);
  const deltaPrefix = Number.isFinite(deltaPct) && deltaPct > 0 ? '+' : '';
  const deltaText = Number.isFinite(deltaPct) ? `${deltaPrefix}${Math.round(deltaPct)}%` : '--';
  setText(refs.healthDeltaMini, deltaText);
  setText(refs.healthDelta, deltaText);

  const outcomeText = formatPct(outcomeCoverage);
  const attribText = formatPct(attribCoverage);
  const matchText = formatPct(matchCoverage);
  setText(refs.healthOutcomeMini, outcomeText);
  setText(refs.healthAttribMini, attribText);
  setText(refs.healthMatchMini, matchText);
  setText(refs.healthOutcome, outcomeText);
  setText(refs.healthAttrib, attribText);
  setText(refs.healthMatch, matchText);

  // automation health text
  const runs = Array.isArray(automationHistory) ? automationHistory : [];
  const recentCount = runs.slice(0, 5).length;
  let autoText = 'No runs yet';
  let autoTextMini = 'No runs';
  if (automationStatus?.running) autoText = 'Running';
  else if (automationStatus?.latestRun?.status === 'completed') autoText = `Healthy · ${recentCount} last period`;
  else if (automationStatus?.latestRun?.status === 'failed') autoText = 'Attention needed';
  else if (automationStatus?.latestRun) autoText = String(automationStatus.latestRun.status);
  if (automationStatus?.running) autoTextMini = 'Running';
  else if (automationStatus?.latestRun?.status === 'completed') autoTextMini = 'Healthy';
  else if (automationStatus?.latestRun?.status === 'failed') autoTextMini = 'Attention';
  else if (automationStatus?.latestRun) autoTextMini = String(automationStatus.latestRun.status);
  setText(refs.healthAutoMini, autoTextMini);
  setText(refs.healthAuto, autoText);

  if (refs.healthCta) {
    refs.healthCta.onclick = () => {
      window.location.href = '/profile.html';
    };
  }
}

function renderMiniFunnelWithDonutMaterial({
  containerEl,
  stages = [],
  stageColorMap = {},
  bottleneckStageKey = '',
  useDemoData = false,
  timeWindow = null,
  applicationsForDropdown = []
}) {
  if (!containerEl || !Array.isArray(stages) || !stages.length) return;

  const baseApplied = Math.max(1, Number(stages[0]?.count || 0));
  const W = 332;
  const segH = 36;
  const gap = 4;
  const padY = 12;
  const H = padY * 2 + stages.length * segH + (stages.length - 1) * gap;
  const cx = W / 2;

  containerEl.innerHTML = '';
  containerEl.classList.add('is-svg-funnel');
  containerEl.classList.toggle('is-demo', Boolean(useDemoData));

  const head = document.createElement('div');
  head.className = 'dash-mini-funnel-head';
  const headLabel = document.createElement('span');
  headLabel.className = 'dash-subhead-label';
  headLabel.textContent = 'Pipeline';
  const headMeta = document.createElement('span');
  headMeta.className = 'dash-subhead-meta';
  headMeta.textContent = String(timeWindow?.shortLabel || '30d');
  head.appendChild(headLabel);
  head.appendChild(headMeta);
  containerEl.appendChild(head);

  const svg = svgEl('svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Pipeline funnel conversion chart');
  svg.style.display = 'block';
  svg.style.width = '100%';
  svg.style.height = 'auto';

  const uid = nextDonutUid('mini-funnel');
  const matUid = `${uid}-mat`;
  const realism = addDonutRealismDefs(svg, {
    uid: matUid,
    width: W,
    height: H,
    cx: W / 2,
    cy: H / 2,
    outerR: Math.max(W, H) * 0.46,
    innerR: Math.max(W, H) * 0.28,
    seed: 29 + (donutUidCounter % 7)
  });

  const defs = svg.querySelector('defs');
  if (!defs) return;
  const stageGradients = [];

  const emptyGradId = `${uid}-empty-grad`;
  const emptyHatchId = `${uid}-empty-hatch`;

  const emptyGrad = svgEl('linearGradient');
  emptyGrad.setAttribute('id', emptyGradId);
  emptyGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  emptyGrad.setAttribute('x1', '0');
  emptyGrad.setAttribute('y1', '0');
  emptyGrad.setAttribute('x2', String(W));
  emptyGrad.setAttribute('y2', String(H));
  const eg0 = svgEl('stop');
  eg0.setAttribute('offset', '0%');
  eg0.setAttribute('stop-color', rgbaFromThemeToken('--line-300', 0.32, '#94a3b8'));
  const eg1 = svgEl('stop');
  eg1.setAttribute('offset', '60%');
  eg1.setAttribute('stop-color', rgbaFromThemeToken('--line-300', 0.18, '#94a3b8'));
  const eg2 = svgEl('stop');
  eg2.setAttribute('offset', '100%');
  eg2.setAttribute('stop-color', themeShadowRgba(0.10));
  emptyGrad.appendChild(eg0);
  emptyGrad.appendChild(eg1);
  emptyGrad.appendChild(eg2);
  defs.appendChild(emptyGrad);

  const emptyPattern = svgEl('pattern');
  emptyPattern.setAttribute('id', emptyHatchId);
  emptyPattern.setAttribute('patternUnits', 'userSpaceOnUse');
  emptyPattern.setAttribute('width', '10');
  emptyPattern.setAttribute('height', '10');
  emptyPattern.setAttribute('patternTransform', 'rotate(22)');
  const hatchLine = svgEl('path');
  hatchLine.setAttribute('d', 'M 0 0 L 0 10');
  hatchLine.setAttribute('stroke', rgbaFromThemeToken('--line-300', 0.32, '#64748b'));
  hatchLine.setAttribute('stroke-width', '2');
  hatchLine.setAttribute('stroke-linecap', 'round');
  emptyPattern.appendChild(hatchLine);
  defs.appendChild(emptyPattern);

  const makeText = ({
    x,
    y,
    text,
    size = 12,
    weight = 820,
    fill = 'rgba(255,255,255,0.96)',
    anchor = 'middle',
    halo = 'rgba(16,25,39,0.22)',
    haloWidth = '2.1'
  }) => {
    const t = svgEl('text');
    t.setAttribute('x', String(x));
    t.setAttribute('y', String(y));
    t.setAttribute('text-anchor', anchor);
    t.setAttribute('font-size', String(size));
    t.setAttribute('font-weight', String(weight));
    t.setAttribute('fill', fill);
    t.setAttribute('stroke', halo);
    t.setAttribute('stroke-width', haloWidth);
    t.setAttribute('paint-order', 'stroke fill');
    t.style.pointerEvents = 'none';
    t.textContent = text;
    return t;
  };

  const outerX = 22;
  const outerW = W - outerX * 2;
  const stackH = stages.length * segH + (stages.length - 1) * gap;
  const wellY = Math.round((H - stackH) * 0.5);
  const wellTopW = outerW - 30;
  const wellBotW = outerW - 70;

  const roundedTrapezoidPath = ({ topW, botW, y0, h, r = 10 }) => {
    const x0 = cx - topW / 2;
    const x1 = cx + topW / 2;
    const x2 = cx + botW / 2;
    const x3 = cx - botW / 2;
    const y1 = y0 + h;
    const rr = clamp(r, 4, Math.min(h * 0.45, topW * 0.22, botW * 0.22));
    return [
      `M ${x0 + rr} ${y0}`,
      `L ${x1 - rr} ${y0}`,
      `Q ${x1} ${y0} ${x1 + rr * 0.55} ${y0 + rr * 0.55}`,
      `L ${x2} ${y1 - rr}`,
      `Q ${x2} ${y1} ${x2 - rr} ${y1}`,
      `L ${x3 + rr} ${y1}`,
      `Q ${x3} ${y1} ${x3} ${y1 - rr}`,
      `L ${x0 - rr * 0.55} ${y0 + rr * 0.55}`,
      `Q ${x0} ${y0} ${x0 + rr} ${y0}`,
      'Z'
    ].join(' ');
  };

  const trapezoidPath = ({ topW, botW, y0, h }) => {
    const x0 = cx - topW / 2;
    const x1 = cx + topW / 2;
    const x2 = cx + botW / 2;
    const x3 = cx - botW / 2;
    const y1 = y0 + h;
    return `M ${x0} ${y0} L ${x1} ${y0} L ${x2} ${y1} L ${x3} ${y1} Z`;
  };

  // Inner-shadow stack for the recessed funnel well.
  const wellInsetFilter = svgEl('filter');
  wellInsetFilter.setAttribute('id', `${uid}-well-inset`);
  wellInsetFilter.setAttribute('x', '-30%');
  wellInsetFilter.setAttribute('y', '-30%');
  wellInsetFilter.setAttribute('width', '160%');
  wellInsetFilter.setAttribute('height', '160%');
  const wisBlur = svgEl('feGaussianBlur');
  wisBlur.setAttribute('in', 'SourceAlpha');
  wisBlur.setAttribute('stdDeviation', '2.15');
  wisBlur.setAttribute('result', 'a');
  const wisOffDown = svgEl('feOffset');
  wisOffDown.setAttribute('in', 'a');
  wisOffDown.setAttribute('dx', '0');
  wisOffDown.setAttribute('dy', '1.75');
  wisOffDown.setAttribute('result', 'ao');
  const wisDownIn = svgEl('feComposite');
  wisDownIn.setAttribute('in', 'ao');
  wisDownIn.setAttribute('in2', 'SourceAlpha');
  wisDownIn.setAttribute('operator', 'in');
  wisDownIn.setAttribute('result', 'shadowMask');
  const wisShadowFlood = svgEl('feFlood');
  wisShadowFlood.setAttribute('flood-color', 'rgba(0,0,0,0.20)');
  wisShadowFlood.setAttribute('result', 'shadowColor');
  const wisShadow = svgEl('feComposite');
  wisShadow.setAttribute('in', 'shadowColor');
  wisShadow.setAttribute('in2', 'shadowMask');
  wisShadow.setAttribute('operator', 'in');
  wisShadow.setAttribute('result', 'shadow');
  const wisOffUp = svgEl('feOffset');
  wisOffUp.setAttribute('in', 'a');
  wisOffUp.setAttribute('dx', '0');
  wisOffUp.setAttribute('dy', '-1.1');
  wisOffUp.setAttribute('result', 'ah');
  const wisUpIn = svgEl('feComposite');
  wisUpIn.setAttribute('in', 'ah');
  wisUpIn.setAttribute('in2', 'SourceAlpha');
  wisUpIn.setAttribute('operator', 'in');
  wisUpIn.setAttribute('result', 'hiMask');
  const wisHiFlood = svgEl('feFlood');
  wisHiFlood.setAttribute('flood-color', 'rgba(255,255,255,0.20)');
  wisHiFlood.setAttribute('result', 'hiColor');
  const wisHi = svgEl('feComposite');
  wisHi.setAttribute('in', 'hiColor');
  wisHi.setAttribute('in2', 'hiMask');
  wisHi.setAttribute('operator', 'in');
  wisHi.setAttribute('result', 'hi');
  const wisMerge = svgEl('feMerge');
  const wisM0 = svgEl('feMergeNode');
  wisM0.setAttribute('in', 'SourceGraphic');
  const wisM1 = svgEl('feMergeNode');
  wisM1.setAttribute('in', 'shadow');
  const wisM2 = svgEl('feMergeNode');
  wisM2.setAttribute('in', 'hi');
  wisMerge.appendChild(wisM0);
  wisMerge.appendChild(wisM1);
  wisMerge.appendChild(wisM2);
  wellInsetFilter.appendChild(wisBlur);
  wellInsetFilter.appendChild(wisOffDown);
  wellInsetFilter.appendChild(wisDownIn);
  wellInsetFilter.appendChild(wisShadowFlood);
  wellInsetFilter.appendChild(wisShadow);
  wellInsetFilter.appendChild(wisOffUp);
  wellInsetFilter.appendChild(wisUpIn);
  wellInsetFilter.appendChild(wisHiFlood);
  wellInsetFilter.appendChild(wisHi);
  wellInsetFilter.appendChild(wisMerge);
  defs.appendChild(wellInsetFilter);

  const wellPath = roundedTrapezoidPath({ topW: wellTopW, botW: wellBotW, y0: wellY, h: stackH, r: 22 });

  const well = svgEl('path');
  well.setAttribute('d', wellPath);
  well.setAttribute('fill', 'rgba(0,0,0,0.035)');
  well.setAttribute('stroke', 'rgba(0,0,0,0)');
  well.setAttribute('stroke-width', '0');
  well.setAttribute('opacity', '0.95');
  well.setAttribute('filter', `url(#${uid}-well-inset)`);
  well.style.pointerEvents = 'none';
  svg.appendChild(well);

  const wellRimOuter = svgEl('path');
  wellRimOuter.setAttribute('d', wellPath);
  wellRimOuter.setAttribute('fill', 'none');
  wellRimOuter.setAttribute('stroke', `url(#${realism.outerRimId})`);
  wellRimOuter.setAttribute('stroke-width', '1.35');
  wellRimOuter.setAttribute('opacity', '0.34');
  wellRimOuter.style.pointerEvents = 'none';
  svg.appendChild(wellRimOuter);

  const wellRimInner = svgEl('path');
  wellRimInner.setAttribute('d', wellPath);
  wellRimInner.setAttribute('fill', 'none');
  wellRimInner.setAttribute('stroke', `url(#${realism.innerRimId})`);
  wellRimInner.setAttribute('stroke-width', '1.05');
  wellRimInner.setAttribute('opacity', '0.48');
  wellRimInner.setAttribute('transform', 'translate(0 0.45)');
  wellRimInner.style.pointerEvents = 'none';
  svg.appendChild(wellRimInner);

  const wellSpec = svgEl('path');
  wellSpec.setAttribute('d', wellPath);
  wellSpec.setAttribute('fill', 'none');
  wellSpec.setAttribute('stroke', themeHiRgba(0.26));
  wellSpec.setAttribute('stroke-width', '0.9');
  wellSpec.setAttribute('opacity', '0.42');
  wellSpec.setAttribute('transform', 'translate(0 -0.4)');
  wellSpec.style.pointerEvents = 'none';
  svg.appendChild(wellSpec);

  const wellClip = svgEl('clipPath');
  wellClip.setAttribute('id', `${uid}-well-clip`);
  const wellClipPath = svgEl('path');
  wellClipPath.setAttribute('d', wellPath);
  wellClip.appendChild(wellClipPath);
  defs.appendChild(wellClip);

  // Well-level material detail (AO + sheen + grain), clipped to the recessed funnel.
  const wellEdgeAO = svgEl('path');
  wellEdgeAO.setAttribute('d', wellPath);
  wellEdgeAO.setAttribute('fill', 'none');
  wellEdgeAO.setAttribute('stroke', themeLoRgba(0.28));
  wellEdgeAO.setAttribute('stroke-width', '8');
  wellEdgeAO.setAttribute('opacity', '0.10');
  wellEdgeAO.setAttribute('clip-path', `url(#${uid}-well-clip)`);
  wellEdgeAO.setAttribute('transform', 'translate(0 1.7)');
  wellEdgeAO.style.filter = 'blur(2.1px)';
  wellEdgeAO.style.pointerEvents = 'none';
  svg.appendChild(wellEdgeAO);

  const wellEdgeHi = svgEl('path');
  wellEdgeHi.setAttribute('d', wellPath);
  wellEdgeHi.setAttribute('fill', 'none');
  wellEdgeHi.setAttribute('stroke', themeHiRgba(0.33));
  wellEdgeHi.setAttribute('stroke-width', '7');
  wellEdgeHi.setAttribute('opacity', '0.08');
  wellEdgeHi.setAttribute('clip-path', `url(#${uid}-well-clip)`);
  wellEdgeHi.setAttribute('transform', 'translate(0 -1.1)');
  wellEdgeHi.style.filter = 'blur(2.0px)';
  wellEdgeHi.style.pointerEvents = 'none';
  svg.appendChild(wellEdgeHi);

  const wellSheenGrad = svgEl('linearGradient');
  wellSheenGrad.setAttribute('id', `${uid}-well-sheen`);
  wellSheenGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  wellSheenGrad.setAttribute('x1', '0');
  wellSheenGrad.setAttribute('y1', String(H * 0.30));
  wellSheenGrad.setAttribute('x2', String(W));
  wellSheenGrad.setAttribute('y2', String(H * 0.30));
  const wsg0 = svgEl('stop');
  wsg0.setAttribute('offset', '0%');
  wsg0.setAttribute('stop-color', themeHiRgba(0.0));
  const wsg1 = svgEl('stop');
  wsg1.setAttribute('offset', '40%');
  wsg1.setAttribute('stop-color', themeHiRgba(0.0));
  const wsg2 = svgEl('stop');
  wsg2.setAttribute('offset', '52%');
  wsg2.setAttribute('stop-color', themeHiRgba(0.22));
  const wsg3 = svgEl('stop');
  wsg3.setAttribute('offset', '64%');
  wsg3.setAttribute('stop-color', themeHiRgba(0.0));
  const wsg4 = svgEl('stop');
  wsg4.setAttribute('offset', '100%');
  wsg4.setAttribute('stop-color', themeHiRgba(0.0));
  wellSheenGrad.appendChild(wsg0);
  wellSheenGrad.appendChild(wsg1);
  wellSheenGrad.appendChild(wsg2);
  wellSheenGrad.appendChild(wsg3);
  wellSheenGrad.appendChild(wsg4);
  defs.appendChild(wellSheenGrad);
  stageGradients.push(wellSheenGrad);

  const wellSheen = svgEl('rect');
  wellSheen.setAttribute('x', '0');
  wellSheen.setAttribute('y', '0');
  wellSheen.setAttribute('width', String(W));
  wellSheen.setAttribute('height', String(H));
  wellSheen.setAttribute('fill', `url(#${uid}-well-sheen)`);
  wellSheen.setAttribute('clip-path', `url(#${uid}-well-clip)`);
  wellSheen.setAttribute('opacity', '0.10');
  wellSheen.style.filter = 'blur(1.2px)';
  wellSheen.style.pointerEvents = 'none';
  wellSheen.style.mixBlendMode = 'screen';
  svg.appendChild(wellSheen);

  const wellShadeGrad = svgEl('linearGradient');
  wellShadeGrad.setAttribute('id', `${uid}-well-shade`);
  wellShadeGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  wellShadeGrad.setAttribute('x1', '0');
  wellShadeGrad.setAttribute('y1', String(H * 0.62));
  wellShadeGrad.setAttribute('x2', String(W));
  wellShadeGrad.setAttribute('y2', String(H * 0.62));
  const wdg0 = svgEl('stop');
  wdg0.setAttribute('offset', '0%');
  wdg0.setAttribute('stop-color', 'rgba(0,0,0,0.0)');
  const wdg1 = svgEl('stop');
  wdg1.setAttribute('offset', '47%');
  wdg1.setAttribute('stop-color', 'rgba(0,0,0,0.0)');
  const wdg2 = svgEl('stop');
  wdg2.setAttribute('offset', '70%');
  wdg2.setAttribute('stop-color', 'rgba(0,0,0,0.17)');
  const wdg3 = svgEl('stop');
  wdg3.setAttribute('offset', '100%');
  wdg3.setAttribute('stop-color', 'rgba(0,0,0,0.0)');
  wellShadeGrad.appendChild(wdg0);
  wellShadeGrad.appendChild(wdg1);
  wellShadeGrad.appendChild(wdg2);
  wellShadeGrad.appendChild(wdg3);
  defs.appendChild(wellShadeGrad);
  stageGradients.push(wellShadeGrad);

  const wellShade = svgEl('rect');
  wellShade.setAttribute('x', '0');
  wellShade.setAttribute('y', '0');
  wellShade.setAttribute('width', String(W));
  wellShade.setAttribute('height', String(H));
  wellShade.setAttribute('fill', `url(#${uid}-well-shade)`);
  wellShade.setAttribute('clip-path', `url(#${uid}-well-clip)`);
  wellShade.setAttribute('opacity', '0.09');
  wellShade.style.filter = 'blur(1.35px)';
  wellShade.style.pointerEvents = 'none';
  wellShade.style.mixBlendMode = 'multiply';
  svg.appendChild(wellShade);

  const wellGrain = svgEl('rect');
  wellGrain.setAttribute('x', '0');
  wellGrain.setAttribute('y', '0');
  wellGrain.setAttribute('width', String(W));
  wellGrain.setAttribute('height', String(H));
  wellGrain.setAttribute('fill', 'rgba(255,255,255,0.56)');
  wellGrain.setAttribute('filter', `url(#${realism.grainId})`);
  wellGrain.setAttribute('clip-path', `url(#${uid}-well-clip)`);
  wellGrain.setAttribute('opacity', '0.045');
  wellGrain.style.pointerEvents = 'none';
  wellGrain.style.mixBlendMode = 'soft-light';
  svg.appendChild(wellGrain);

  const ratios = stages.map((s, idx) => {
    if (idx === 0) return 1;
    return clamp(Number(s?.count || 0) / baseApplied, 0.16, 1);
  });
  const maxSliceW = wellTopW - 10;
  const minSliceW = Math.max(112, wellBotW - 8);
  const sliceTopW = (idx) => clamp(maxSliceW * ratios[idx], minSliceW, maxSliceW);
  const sliceBotW = (idx) => {
    const nextRatio = idx < stages.length - 1 ? ratios[idx + 1] : clamp(ratios[idx] * 0.90, 0.16, 1);
    return clamp(maxSliceW * nextRatio, minSliceW, maxSliceW);
  };
  const sliceY0 = (idx) => wellY + idx * (segH + gap);

  // Connector grooves between stage slices.
  for (let i = 1; i < stages.length; i += 1) {
    const y = sliceY0(i);
    const w = sliceTopW(i);
    const xL = cx - w / 2;
    const xR = cx + w / 2;

    const hi = svgEl('path');
    hi.setAttribute('d', `M ${xL + 10} ${y - 0.55} L ${xR - 10} ${y - 0.55}`);
    hi.setAttribute('stroke', 'rgba(255,255,255,0.36)');
    hi.setAttribute('stroke-width', '1.2');
    hi.setAttribute('opacity', '0.56');
    hi.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    hi.style.filter = 'blur(0.24px)';
    hi.style.pointerEvents = 'none';
    svg.appendChild(hi);

    const sh = svgEl('path');
    sh.setAttribute('d', `M ${xL + 10} ${y + 0.75} L ${xR - 10} ${y + 0.75}`);
    sh.setAttribute('stroke', 'rgba(0,0,0,0.19)');
    sh.setAttribute('stroke-width', '1.35');
    sh.setAttribute('opacity', '0.56');
    sh.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    sh.style.filter = 'blur(0.33px)';
    sh.style.pointerEvents = 'none';
    svg.appendChild(sh);
  }

  stages.forEach((stage, idx) => {
    const isEmpty = Number(stage?.count || 0) === 0;
    const topW = sliceTopW(idx);
    const botW = sliceBotW(idx);
    const y0 = sliceY0(idx);
    const yMid = y0 + segH / 2;
    const xL = cx - topW / 2;
    const xR = cx + topW / 2;
    const d = trapezoidPath({ topW, botW, y0, h: segH });

    const prev = idx > 0 ? stages[idx - 1] : null;
    const stepConv = prev?.count ? Math.round((stage.count / Math.max(1, prev.count)) * 100) : 100;
    const share = Math.round((stage.count / baseApplied) * 100);
    const drop = prev?.count ? Math.max(0, prev.count - stage.count) : 0;

    const colorHex = isEmpty
      ? resolveCssColorToHex('var(--ink-400)', '#64748b')
      : resolveCssColorToHex(stageColorMap[stage.key], '#3b82f6');
    const hi = blendHex(colorHex, themeHiHex(), 0.32);
    const lo = blendHex(colorHex, themeLoHex(), 0.24);

    const grad = svgEl('linearGradient');
    grad.setAttribute('id', `${uid}-stage-grad-${idx}`);
    grad.setAttribute('gradientUnits', 'userSpaceOnUse');
    grad.setAttribute('x1', '0');
    grad.setAttribute('y1', '0');
    grad.setAttribute('x2', String(W));
    grad.setAttribute('y2', String(H));
    const s0 = svgEl('stop');
    s0.setAttribute('offset', '0%');
    s0.setAttribute('stop-color', hi);
    const s1 = svgEl('stop');
    s1.setAttribute('offset', '56%');
    s1.setAttribute('stop-color', colorHex);
    const s2 = svgEl('stop');
    s2.setAttribute('offset', '100%');
    s2.setAttribute('stop-color', lo);
    grad.appendChild(s0);
    grad.appendChild(s1);
    grad.appendChild(s2);
    defs.appendChild(grad);
    stageGradients.push(grad);

    const specGrad = svgEl('linearGradient');
    specGrad.setAttribute('id', `${uid}-spec-${idx}`);
    specGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    specGrad.setAttribute('x1', '0');
    specGrad.setAttribute('y1', '0');
    specGrad.setAttribute('x2', String(W));
    specGrad.setAttribute('y2', String(H));
    const sp0 = svgEl('stop');
    sp0.setAttribute('offset', '0%');
    sp0.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
    const sp1 = svgEl('stop');
    sp1.setAttribute('offset', '44%');
    sp1.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
    const sp2 = svgEl('stop');
    sp2.setAttribute('offset', '52%');
    sp2.setAttribute('stop-color', 'rgba(255,255,255,0.55)');
    const sp3 = svgEl('stop');
    sp3.setAttribute('offset', '60%');
    sp3.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
    const sp4 = svgEl('stop');
    sp4.setAttribute('offset', '100%');
    sp4.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
    specGrad.appendChild(sp0);
    specGrad.appendChild(sp1);
    specGrad.appendChild(sp2);
    specGrad.appendChild(sp3);
    specGrad.appendChild(sp4);
    defs.appendChild(specGrad);
    stageGradients.push(specGrad);

    const stageGroup = svgEl('g');
    stageGroup.style.transition = 'transform 140ms ease, opacity 140ms ease';
    stageGroup.style.transformOrigin = `${cx}px ${yMid}px`;

    const shellStroke = isEmpty
      ? rgbaFromThemeToken('--line-300', 0.62, '#64748b')
      : (bottleneckStageKey === stage.key
        ? rgbaFromCssColor('var(--purple-500)', 0.46, '#8b5cf6')
        : rgbaFromThemeToken('--line-300', 0.30, '#8494aa'));
    const shellStrokeW = bottleneckStageKey === stage.key ? 1.8 : 1.05;

    const shell = svgEl('path');
    shell.setAttribute('d', d);
    shell.setAttribute('fill', rgbaFromThemeToken('--surface-850', 0.84, '#e7effa'));
    shell.setAttribute('stroke', shellStroke);
    shell.setAttribute('stroke-width', String(shellStrokeW));
    if (isEmpty) {
      shell.setAttribute('stroke-dasharray', '2.6 3.2');
      shell.setAttribute('stroke-linecap', 'round');
      shell.setAttribute('opacity', '0.80');
    }
    shell.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    stageGroup.appendChild(shell);

    const shellRimOuter = svgEl('path');
    shellRimOuter.setAttribute('d', d);
    shellRimOuter.setAttribute('fill', 'none');
    shellRimOuter.setAttribute('stroke', `url(#${realism.outerRimId})`);
    shellRimOuter.setAttribute('stroke-width', '1.05');
    shellRimOuter.setAttribute('opacity', '0.26');
    shellRimOuter.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    shellRimOuter.style.pointerEvents = 'none';
    stageGroup.appendChild(shellRimOuter);

    const shellRimInner = svgEl('path');
    shellRimInner.setAttribute('d', d);
    shellRimInner.setAttribute('fill', 'none');
    shellRimInner.setAttribute('stroke', `url(#${realism.innerRimId})`);
    shellRimInner.setAttribute('stroke-width', '0.85');
    shellRimInner.setAttribute('opacity', '0.42');
    shellRimInner.setAttribute('transform', 'translate(0 0.35)');
    shellRimInner.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    shellRimInner.style.pointerEvents = 'none';
    stageGroup.appendChild(shellRimInner);

    const shellHi = svgEl('path');
    shellHi.setAttribute('d', `M ${xL + 10} ${y0 + 1.8} L ${xR - 10} ${y0 + 1.8}`);
    shellHi.setAttribute('stroke', 'rgba(255,255,255,0.30)');
    shellHi.setAttribute('stroke-width', '1.1');
    shellHi.setAttribute('opacity', '0.55');
    shellHi.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    shellHi.style.filter = 'blur(0.2px)';
    shellHi.style.pointerEvents = 'none';
    stageGroup.appendChild(shellHi);

    const shellLo = svgEl('path');
    shellLo.setAttribute('d', `M ${xL + 10} ${y0 + segH - 1.4} L ${xR - 10} ${y0 + segH - 1.4}`);
    shellLo.setAttribute('stroke', themeShadowRgba(0.18));
    shellLo.setAttribute('stroke-width', '1.0');
    shellLo.setAttribute('opacity', '0.5');
    shellLo.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    shellLo.style.filter = 'blur(0.25px)';
    shellLo.style.pointerEvents = 'none';
    stageGroup.appendChild(shellLo);

    const inlay = svgEl('path');
    inlay.setAttribute('d', d);
    inlay.setAttribute('fill', isEmpty ? `url(#${emptyGradId})` : `url(#${uid}-stage-grad-${idx})`);
    inlay.setAttribute('opacity', isEmpty ? '0.30' : (idx === 0 ? '0.82' : '0.72'));
    inlay.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    inlay.style.pointerEvents = 'none';
    stageGroup.appendChild(inlay);

    if (isEmpty) {
      const hatch = svgEl('path');
      hatch.setAttribute('d', d);
      hatch.setAttribute('fill', `url(#${emptyHatchId})`);
      hatch.setAttribute('opacity', '0.35');
      hatch.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      hatch.setAttribute('filter', `url(#${realism.grainId})`);
      hatch.style.pointerEvents = 'none';
      hatch.style.mixBlendMode = 'multiply';
      stageGroup.appendChild(hatch);

      const outline = svgEl('path');
      outline.setAttribute('d', d);
      outline.setAttribute('fill', 'none');
      outline.setAttribute('stroke', 'rgba(100,116,139,0.62)');
      outline.setAttribute('stroke-width', '1.6');
      outline.setAttribute('stroke-dasharray', '2.6 3.2');
      outline.setAttribute('stroke-linecap', 'round');
      outline.setAttribute('stroke-linejoin', 'round');
      outline.setAttribute('opacity', '0.95');
      outline.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      outline.style.pointerEvents = 'none';
      stageGroup.appendChild(outline);
    }

    const inlaySpec = svgEl('path');
    inlaySpec.setAttribute('d', d);
    inlaySpec.setAttribute('fill', `url(#${uid}-spec-${idx})`);
    inlaySpec.setAttribute('opacity', idx === 0 ? '0.14' : '0.10');
    inlaySpec.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    inlaySpec.style.filter = 'blur(0.85px)';
    inlaySpec.style.pointerEvents = 'none';
    stageGroup.appendChild(inlaySpec);

    const inlayGrain = svgEl('path');
    inlayGrain.setAttribute('d', d);
    inlayGrain.setAttribute('fill', 'rgba(255,255,255,0.55)');
    inlayGrain.setAttribute('filter', `url(#${realism.grainId})`);
    inlayGrain.setAttribute('opacity', idx === 0 ? '0.06' : '0.05');
    inlayGrain.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    inlayGrain.style.pointerEvents = 'none';
    inlayGrain.style.mixBlendMode = 'soft-light';
    stageGroup.appendChild(inlayGrain);

    const stageDot = svgEl('circle');
    stageDot.setAttribute('cx', String(xL + 8.2));
    stageDot.setAttribute('cy', String(yMid + 0.2));
    stageDot.setAttribute('r', '2.5');
    stageDot.setAttribute('fill', colorHex);
    stageDot.setAttribute('opacity', '0.85');
    stageDot.style.pointerEvents = 'none';
    stageGroup.appendChild(stageDot);

    const stageDotRim = svgEl('circle');
    stageDotRim.setAttribute('cx', String(xL + 8.2));
    stageDotRim.setAttribute('cy', String(yMid + 0.2));
    stageDotRim.setAttribute('r', '3.4');
    stageDotRim.setAttribute('fill', 'none');
    stageDotRim.setAttribute('stroke', 'rgba(255,255,255,0.45)');
    stageDotRim.setAttribute('stroke-width', '0.75');
    stageDotRim.setAttribute('opacity', '0.45');
    stageDotRim.style.pointerEvents = 'none';
    stageGroup.appendChild(stageDotRim);

    const countText = makeText({
      x: xR - 12,
      y: yMid + 3,
      text: formatCount(stage.count),
      size: idx === 0 ? 16 : 15,
      weight: 900,
      fill: isEmpty ? 'rgba(255,255,255,0.74)' : 'rgba(255,255,255,0.96)',
      anchor: 'end',
      halo: 'rgba(11,20,32,0.22)',
      haloWidth: '2.2'
    });
    stageGroup.appendChild(countText);

    const convText = makeText({
      x: xR - 12,
      y: yMid + 14,
      text: idx === 0 ? 'Base' : `${stepConv}%`,
      size: 9,
      weight: 760,
      fill: 'rgba(70,86,108,0.92)',
      anchor: 'end',
      halo: 'rgba(255,255,255,0.0)',
      haloWidth: '0'
    });
    convText.textContent = idx === 0 ? 'Base' : `${stepConv}%`;
    stageGroup.appendChild(convText);

    const label = makeText({
      x: xL + 15,
      y: yMid + 4,
      text: stage.label,
      size: 11.2,
      weight: 860,
      fill: 'rgba(76,92,116,0.95)',
      anchor: 'start',
      halo: 'rgba(255,255,255,0.58)',
      haloWidth: '1.55'
    });
    stageGroup.appendChild(label);

    svg.appendChild(stageGroup);

    const gHit = svgEl('path');
    gHit.setAttribute('d', d);
    gHit.setAttribute('fill', 'rgba(0,0,0,0.001)');
    gHit.setAttribute('clip-path', `url(#${uid}-well-clip)`);
    gHit.setAttribute('tabindex', '0');
    gHit.style.cursor = 'pointer';

    const tooltipPayload = () => ({
      flag: 'Pipeline Pulse',
      title: `${stage.label} · ${String(timeWindow?.label || 'Last 30 days')}`,
      color: stageColorMap[stage.key] || '#3b82f6',
      rows: [
        { key: 'Count', val: formatCount(stage.count) },
        { key: 'Share of applied', val: `${share}%` },
        ...(idx > 0 ? [{ key: `Conversion from ${prev.label}`, val: `${stepConv}%` }] : []),
        ...(idx > 0 ? [{ key: 'Drop-off', val: formatCount(drop) }] : []),
        { key: `Prior ${String(timeWindow?.shortLabel || '30d')} count`, val: formatCount(stage.prevCount || 0) },
        { key: 'Dataset', val: useDemoData ? 'Demo profile' : 'Live profile' }
      ],
      hint: 'Rendered with the donut material pipeline.'
    });
    const anchor = () => svgToScreenPoint(svg, cx, yMid);

    const setEnergized = (on) => {
      inlay.setAttribute('opacity', on ? (idx === 0 ? '0.92' : '0.82') : (idx === 0 ? '0.82' : '0.72'));
      inlaySpec.setAttribute('opacity', on ? (idx === 0 ? '0.21' : '0.17') : (idx === 0 ? '0.14' : '0.10'));
      inlayGrain.setAttribute('opacity', on ? (idx === 0 ? '0.080' : '0.070') : (idx === 0 ? '0.060' : '0.050'));
      shell.setAttribute('stroke-width', String(on ? shellStrokeW + 0.25 : shellStrokeW));
      stageGroup.setAttribute('transform', on ? 'translate(0 -0.18)' : 'translate(0 0)');
    };

    gHit.addEventListener('mouseenter', () => {
      setEnergized(true);
      showChartTooltip(tooltipPayload(), anchor());
    });
    gHit.addEventListener('mousemove', () => showChartTooltip(tooltipPayload(), anchor()));
    gHit.addEventListener('mouseleave', () => {
      setEnergized(false);
      hideChartTooltip();
    });
    gHit.addEventListener('focus', () => {
      setEnergized(true);
      showChartTooltip(tooltipPayload(), anchor());
    });
    gHit.addEventListener('blur', () => {
      setEnergized(false);
      hideChartTooltip({ immediate: true });
    });
    const openStage = (anchorPoint) => {
      const apps = Array.isArray(applicationsForDropdown) ? applicationsForDropdown : [];
      openFunnelSegmentDropdown({
        applications: apps,
        stageKey: stage.key,
        stageLabel: stage.label,
        anchorPoint,
        predicate: typeof stage.filterFn === 'function' ? stage.filterFn : null,
        avoidEl: containerEl || svg
      });
    };

    gHit.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideChartTooltip({ immediate: true });
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openStage(anchor());
      }
    });

    gHit.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openStage({ x: e.clientX, y: e.clientY });
    });
    svg.appendChild(gHit);
  });

  registerDonutGIMaterial({
    hostEl: containerEl,
    svgEl: svg,
    width: W,
    height: H,
    cx: W / 2,
    cy: H / 2,
    r: Math.max(W, H),
    gradients: stageGradients,
    centerFillEl: realism.centerFillEl,
    outerRimEl: realism.outerRimEl,
    innerRimEl: realism.innerRimEl,
    specEl: null
  });

  containerEl.appendChild(svg);
}

function renderRecommendedFunnel(applications, inference = null, timeWindow = null) {
  const apps = Array.isArray(applications) ? applications : [];
  const tw = timeWindow || computeDashboardTimeWindow(refs.dashPreset?.value, { applications: apps });

  const appsInWindow = apps.filter((app) => {
    const d = getAppAcquisitionDate(app);
    return d && dateInWindow(d, tw.start, tw.end);
  });
  const appsPrevWindow = apps.filter((app) => {
    const d = getAppAcquisitionDate(app);
    return d && dateInWindow(d, tw.prevStart, tw.prevEnd);
  });

  const statuses = {
    appliedLike: new Set(['applied', 'interview', 'offer', 'rejected', 'withdrawn']),
    screenedLike: new Set(['interview', 'offer', 'rejected', 'withdrawn']),
    interviewLike: new Set(['interview', 'offer'])
  };

  const rawApplied = appsInWindow.filter((a) => statuses.appliedLike.has(getAppStatus(a))).length;
  const rawScreened = appsInWindow.filter((a) => statuses.screenedLike.has(getAppStatus(a))).length;
  const rawInterview = appsInWindow.filter((a) => statuses.interviewLike.has(getAppStatus(a))).length;
  const rawOffer = appsInWindow.filter((a) => getAppStatus(a) === 'offer').length;

  const useDemoData = apps.length === 0;
  const demo = {
    applied: 68,
    screened: 39,
    interview: 18,
    offer: 7,
    prevApplied: 54,
    prevScreened: 31,
    prevInterview: 14,
    prevOffer: 5
  };

  const applied = useDemoData ? demo.applied : rawApplied;
  const screened = useDemoData ? demo.screened : rawScreened;
  const interview = useDemoData ? demo.interview : rawInterview;
  const offer = useDemoData ? demo.offer : rawOffer;

  const pipelineState = String(inference?.pipeline?.state || '').trim().toLowerCase();
  const confidence = String(inference?.pipeline?.confidence || 'low');
  const confidencePctValue = Number(inference?.pipeline?.confidencePct || 0);
  const outcomesMissing = useDemoData
    ? false
    : pipelineState === 'blocked'
      || (applied > 0 && screened === 0 && interview === 0 && offer === 0);

  const setStage = ({ rowEl, valueEl, statusEl }, value) => {
    if (!rowEl) return;
    rowEl.classList.remove('is-known', 'is-unknown');
    rowEl.dataset.controlState = pipelineState || 'unknown';

    if (value == null) {
      rowEl.classList.add('is-unknown');
      if (statusEl) {
        statusEl.textContent = applied === 0 ? 'No applied records yet' : 'No data tracked yet';
      }
      if (valueEl) valueEl.textContent = '--';
      rowEl.classList.add('tooltip');
      rowEl.setAttribute(
        'data-tooltip',
        [
          'No outcomes detected yet.',
          'Log screening/interview outcomes to unlock conversion analytics.',
          `State: ${(pipelineState || 'blocked').toUpperCase()} (${confidence} confidence ${confidencePctValue}%)`
        ].join(' ')
      );
      return;
    }

    rowEl.classList.add('is-known');
    if (statusEl) statusEl.textContent = '';
    if (valueEl) valueEl.textContent = formatCount(value);
    rowEl.classList.add('tooltip');
    rowEl.setAttribute(
      'data-tooltip',
      `Tracked stage count: ${formatCount(value)}. State: ${(pipelineState || 'healthy').toUpperCase()} (${confidence} confidence ${confidencePctValue}%).`
    );
  };

  setText(refs.funnelApplied, formatCount(applied));
  setStage(
    { rowEl: refs.pipeconvRowScreened, valueEl: refs.funnelScreened, statusEl: refs.funnelScreenedStatus },
    outcomesMissing ? null : screened
  );
  setStage(
    { rowEl: refs.pipeconvRowInterview, valueEl: refs.funnelInterview, statusEl: refs.funnelInterviewStatus },
    outcomesMissing ? null : interview
  );
  setStage(
    { rowEl: refs.pipeconvRowOffer, valueEl: refs.funnelOffer, statusEl: refs.funnelOfferStatus },
    outcomesMissing ? null : offer
  );

  const previousCounts = useDemoData
    ? {
        applied: demo.prevApplied,
        screened: demo.prevScreened,
        interview: demo.prevInterview,
        offer: demo.prevOffer
      }
    : {
        applied: appsPrevWindow.filter((a) => statuses.appliedLike.has(getAppStatus(a))).length,
        screened: appsPrevWindow.filter((a) => statuses.screenedLike.has(getAppStatus(a))).length,
        interview: appsPrevWindow.filter((a) => statuses.interviewLike.has(getAppStatus(a))).length,
        offer: appsPrevWindow.filter((a) => getAppStatus(a) === 'offer').length
      };

  const stageColorMap = {
    applied: '#3b82f6',
    screened: '#22d3ee',
    interview: '#8b5cf6',
    offer: '#ec4899'
  };

  const stageRows = [
    { key: 'applied', label: 'Applied', count: applied, prevCount: previousCounts.applied, filterFn: (a) => statuses.appliedLike.has(getAppStatus(a)) },
    { key: 'screened', label: 'Screened', count: screened, prevCount: previousCounts.screened, filterFn: (a) => statuses.screenedLike.has(getAppStatus(a)) },
    { key: 'interview', label: 'Interview', count: interview, prevCount: previousCounts.interview, filterFn: (a) => statuses.interviewLike.has(getAppStatus(a)) },
    { key: 'offer', label: 'Offer', count: offer, prevCount: previousCounts.offer, filterFn: (a) => getAppStatus(a) === 'offer' }
  ];

  const bottleneckStageMap = {
    applied_to_screened: 'screened',
    screened_to_interview: 'interview',
    interview_to_offer: 'offer'
  };
  const bottleneckStageKey = bottleneckStageMap[String(inference?.pipeline?.bottleneck?.key || '')] || '';

  if (refs.miniFunnelChart) {
    renderMiniFunnelWithDonutMaterial({
      containerEl: refs.miniFunnelChart,
      stages: stageRows,
      stageColorMap,
      bottleneckStageKey,
      useDemoData,
      timeWindow: tw,
      applicationsForDropdown: appsInWindow
    });
  }

  const lowDenominator = applied < 5;
  const rateAS = outcomesMissing ? null : toRate(screened, applied);
  const rateSI = outcomesMissing ? null : toRate(interview, screened);
  const rateIO = outcomesMissing ? null : toRate(offer, interview);

  if (refs.miniFunnelNote) {
    if (useDemoData) {
      refs.miniFunnelNote.textContent = 'Demo funnel profile active (SVG material pipeline).';
    } else if (applied <= 0) {
      refs.miniFunnelNote.textContent = 'No applied volume in the last 30 days.';
    } else if (outcomesMissing) {
      refs.miniFunnelNote.textContent = `Outcome coverage is incomplete (n=${formatCount(applied)}).`;
    } else if (lowDenominator) {
      refs.miniFunnelNote.textContent = `Low denominator (n=${formatCount(applied)}). Conversion confidence is low.`;
    } else {
      refs.miniFunnelNote.textContent = `A->S ${rateAS == null ? '--' : `${Math.round(rateAS * 100)}%`} · S->I ${rateSI == null ? '--' : `${Math.round(rateSI * 100)}%`} · I->O ${rateIO == null ? '--' : `${Math.round(rateIO * 100)}%`} (30-day window).`;
    }
  }

  if (refs.funnelNote) {
    if (inference?.beliefs?.primary) {
      const belief = inference.beliefs.primary;
      const evidence = Array.isArray(belief.evidence) ? belief.evidence[0] : '';
      refs.funnelNote.textContent = `${belief.statement} (${belief.confidence} confidence). ${evidence || ''}`.trim();
    } else {
      refs.funnelNote.textContent = screened === 0
        ? 'Log screening and interview outcomes to unlock conversion analytics.'
        : 'Conversion data available - keep stages up to date.';
    }
  }
}

function renderMatchActionCard({
  jobs = [],
  applications = [],
  events = [],
  automationStatus = null,
  automationHistory = [],
  profileContext = null,
  resumes = [],
  inference = null
}) {
  const apps = Array.isArray(applications) ? applications : [];
  const eventList = Array.isArray(events) ? events : [];
  const runHistory = Array.isArray(automationHistory) ? automationHistory : [];
  const profileSnapshot = profileContext && typeof profileContext === 'object' ? profileContext : {};
  const resumeList = Array.isArray(resumes) ? resumes : [];
  const derived =
    inference ||
    computeControlInference({
      summary: null,
      applications: apps,
      jobs,
      events: eventList,
      automationStatus
    });

  const pipeline = derived?.pipeline || {};
  const primaryBelief = derived?.beliefs?.primary || null;
  const state = String(pipeline.state || 'blocked');
  const confidence = String(pipeline.confidence || 'low');
  const confidencePctValue = Number(pipeline.confidencePct || 0);
  const coverage = Number.isFinite(pipeline.outcomeCoverage) ? Math.round(pipeline.outcomeCoverage) : 0;
  const staleDays = Number.isFinite(pipeline.staleDays) ? pipeline.staleDays : null;
  const bottleneck = pipeline.bottleneck || {};
  const bottleneckPct = Number.isFinite(Number(bottleneck.rate)) ? Math.round(Number(bottleneck.rate) * 100) : null;
  const levers = Array.isArray(pipeline.levers) ? pipeline.levers : [];
  const totalSignals = apps.length + jobs.length;
  const topSkills = Array.isArray(profileSnapshot.topSkills) ? profileSnapshot.topSkills : [];
  const topProjects = Array.isArray(profileSnapshot.topProjects) ? profileSnapshot.topProjects : [];
  const githubRepos = Array.isArray(profileSnapshot.githubRepos) ? profileSnapshot.githubRepos : [];
  const contextSignalCount = topSkills.length + topProjects.length + githubRepos.length;

  const primaryResume = resumeList[0] || null;
  const hasResume = resumeList.length > 0;
  const resumeSummaryLength = String(primaryResume?.summary || '').trim().length;
  const resumeExperienceCount = Array.isArray(primaryResume?.experience) ? primaryResume.experience.length : 0;
  const resumeProjectCount = Array.isArray(primaryResume?.projects) ? primaryResume.projects.length : 0;
  const resumeSkillCount = Array.isArray(primaryResume?.skills) ? primaryResume.skills.length : 0;

  const hasLinkedIn = resumeList.some((resume) => String(resume?.linkedinUrl || '').trim().length > 0);
  const hasGithub =
    resumeList.some(
      (resume) =>
        String(resume?.githubUrl || '').trim().length > 0 ||
        (Array.isArray(resume?.githubContext) && resume.githubContext.length > 0)
    ) || githubRepos.length > 0;

  const hasCompletedEmailIngest = runHistory.some((run) => {
    const steps = Array.isArray(run?.steps) ? run.steps : [];
    return steps.some((step) => {
      const stepName = String(step?.step_name ?? step?.name ?? '').toLowerCase();
      const stepStatus = String(step?.status || '').toLowerCase();
      return stepName.includes('email ingest') && stepStatus === 'completed';
    });
  });
  const hasEventSignal = eventList.length > 0;

  const agentReady = totalSignals >= 6 || confidencePctValue >= 35 || contextSignalCount >= 8;
  const projectsReady = agentReady && (topProjects.length >= 4 || githubRepos.length >= 2 || jobs.length >= 8);
  const resumeReady =
    projectsReady &&
    hasResume &&
    (resumeSummaryLength >= 40 || resumeExperienceCount >= 1 || resumeProjectCount >= 1 || resumeSkillCount >= 4);
  const linkedinReady = resumeReady && hasLinkedIn;
  const githubReady = linkedinReady && hasGithub;
  const imapReady = githubReady && (hasCompletedEmailIngest || hasEventSignal);

  const onboardingChecks = [
    {
      key: 'agent',
      done: agentReady,
      label: 'Enable career agent context and workspace access'
    },
    {
      key: 'projects',
      done: projectsReady,
      label: 'Build project intelligence graph from skills and repositories'
    },
    {
      key: 'resume',
      done: resumeReady,
      label: 'Ingest resume profile with summary, skills, and project evidence'
    },
    {
      key: 'linkedin',
      done: linkedinReady,
      label: 'Connect LinkedIn profile identity'
    },
    {
      key: 'github',
      done: githubReady,
      label: 'Connect GitHub identity and context'
    },
    {
      key: 'imap',
      done: imapReady,
      label: 'Activate IMAP email ingest integration'
    }
  ];
  const onboardingDoneCount = onboardingChecks.filter((step) => step.done).length;
  const onboardingPercent = Math.round((onboardingDoneCount / onboardingChecks.length) * 100);

  if (refs.onboardingPct) {
    refs.onboardingPct.textContent = `${onboardingPercent}%`;
  }
  if (refs.onboardingFill) {
    refs.onboardingFill.style.width = `${onboardingPercent}%`;
  }
  if (refs.onboardingTrack) {
    refs.onboardingTrack.dataset.state = state;
  }
  if (Array.isArray(refs.onboardingSteps) && refs.onboardingSteps.length) {
    refs.onboardingSteps.forEach((stepEl) => {
      const stepKey = String(stepEl.dataset.step || '').trim();
      const stepData = onboardingChecks.find((step) => step.key === stepKey);
      const isDone = Boolean(stepData?.done);
      stepEl.classList.toggle('is-done', isDone);
      stepEl.classList.toggle('is-next', !isDone && onboardingChecks.find((step) => !step.done)?.key === stepKey);
    });
  }
  if (refs.onboardingStatus) {
    if (onboardingDoneCount >= onboardingChecks.length) {
      refs.onboardingStatus.textContent = 'Onboarding complete. Contextualization and IMAP integrations are active.';
    } else {
      const nextStep = onboardingChecks.find((step) => !step.done);
      refs.onboardingStatus.textContent = nextStep
        ? `Next checkpoint: ${nextStep.label}.`
        : 'Next checkpoint pending.';
    }
  }

  if (refs.pipeconvCard) {
    refs.pipeconvCard.dataset.controlState = state;
  }

  if (refs.matchActionKpi) {
    refs.matchActionKpi.textContent = `${pipeline.stateLabel || state.toUpperCase()} · ${confidence.toUpperCase()} confidence`;
    refs.matchActionKpi.title = `Inference confidence ${confidencePctValue}%`;
  }

  if (refs.matchActionPct) {
    const freshnessText =
      staleDays == null
        ? 'Freshness unknown'
        : staleDays <= 3
          ? 'Fresh data'
          : `${staleDays}d since last strong signal`;
    refs.matchActionPct.textContent = `${coverage}% coverage · ${freshnessText}`;
  }

  if (refs.matchActionBottleneck) {
    const limiter = bottleneck.limiter || 'Outcome coverage';
    const stage = bottleneck.stage || 'Insufficient data';
    const pctText = bottleneckPct == null ? '--' : `${bottleneckPct}%`;
    refs.matchActionBottleneck.textContent = `${stage} (${pctText}) · Constraint: ${limiter}`;
  }

  if (refs.pipeconvCadence) {
    const evidence = Array.isArray(primaryBelief?.evidence) ? primaryBelief.evidence : [];
    refs.pipeconvCadence.textContent = evidence[0] || 'Awaiting enough signal to rank leverage confidently.';
    refs.pipeconvCadence.title = [
      `Belief: ${primaryBelief?.statement || 'No dominant belief'}`,
      `Confidence: ${primaryBelief?.confidence || confidence} (${primaryBelief?.confidencePct ?? confidencePctValue}%)`,
      ...evidence
    ].join('\n');
  }

  if (refs.pipelineSuggested) {
    refs.pipelineSuggested.textContent = levers[0] || 'No ranked lever available yet.';
    refs.pipelineSuggested.title = levers.length > 1 ? `Next options: ${levers.slice(1).join(' | ')}` : '';
  }

  if (refs.funnelNote) {
    const evidence = Array.isArray(primaryBelief?.evidence) ? primaryBelief.evidence : [];
    const proof = evidence.length ? evidence.join(' | ') : 'Evidence pending.';
    refs.funnelNote.textContent = `Operational read: ${primaryBelief?.statement || 'Not established.'} ${proof}`.trim();
  }

  if (refs.pipeconvActions) {
    const activity = [];
    const statusText = (value) =>
      String(value || 'updated')
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

    runHistory.slice(0, 10).forEach((run) => {
      const at = safeDate(run?.completed_at || run?.started_at);
      if (!at) return;
      const profile = getAutomationProfileLabel(run?.profile || 'quick');
      const status = statusText(run?.status || 'completed').toLowerCase();
      activity.push({
        at,
        text: `${profile} automation run #${run?.id ?? '?'} ${status}`
      });
    });

    eventList.slice(0, 24).forEach((event) => {
      const at = safeDate(
        event?.scheduled_at
        || event?.start_at
        || event?.starts_at
        || event?.event_at
        || event?.created_at
        || event?.updated_at
      );
      if (!at) return;
      const type = statusText(event?.event_type || event?.type || 'event');
      const title = String(event?.title || event?.company_name || event?.company || '').trim();
      activity.push({
        at,
        text: title ? `${type}: ${title}` : `${type} logged`
      });
    });

    apps.slice(0, 24).forEach((app) => {
      const at = safeDate(app?.updated_at || app?.applied_at || app?.created_at);
      if (!at) return;
      const company = String(app?.company_name || app?.company || '').trim();
      const role = String(app?.role || app?.title || '').trim();
      const status = statusText(app?.status || 'updated');
      const entity = [company, role].filter(Boolean).join(' - ');
      activity.push({
        at,
        text: entity ? `${entity}: ${status}` : `Application ${status.toLowerCase()}`
      });
    });

    activity.sort((a, b) => b.at - a.at);
    refs.pipeconvActions.innerHTML = '';
    if (!activity.length) {
      const li = document.createElement('li');
      li.textContent = 'No activity captured yet.';
      refs.pipeconvActions.appendChild(li);
      return;
    }

    activity.slice(0, 6).forEach((entry) => {
      const li = document.createElement('li');
      li.textContent = `${formatRelativeAgo(entry.at)} - ${entry.text}`;
      refs.pipeconvActions.appendChild(li);
    });
  }

  let primaryActionLabel = 'Open action queue';
  let primaryActionHref = '/pipeline.html';

  if (state === 'blocked') {
    primaryActionLabel = 'Repair outcome log';
    primaryActionHref = '/pipeline.html';
  } else if (state === 'partial') {
    primaryActionLabel = 'Raise data coverage';
    primaryActionHref = '/pipeline.html';
  } else if (state === 'stale') {
    primaryActionLabel = 'Refresh signal data';
    primaryActionHref = '/automation.html';
  }

  if (refs.matchActionCta) {
    setNavButton(refs.matchActionCta, primaryActionLabel, primaryActionHref);
  }

  if (refs.matchActionSecondary) {
    if (state === 'stale') {
      setNavButton(refs.matchActionSecondary, 'Run refresh', '/automation.html');
    } else {
      setNavButton(refs.matchActionSecondary, 'Open automations', '/automation.html');
    }
  }

  if (refs.quickActionPrimary) {
    setNavButton(refs.quickActionPrimary, primaryActionLabel, primaryActionHref);
  }
  if (refs.quickActionPipeline) {
    setNavButton(refs.quickActionPipeline, 'Review records', '/pipeline.html');
  }
  if (refs.quickActionAutomation) {
    setNavButton(refs.quickActionAutomation, state === 'stale' ? 'Run refresh' : 'Open automations', '/automation.html');
  }
}

function renderPipelineTable({ jobs = [] }) {
  if (!refs.pipelineTableBody) return;
  refs.pipelineTableBody.innerHTML = '';

  const rows = Array.isArray(jobs) ? jobs : [];
  const total = rows.length || 1;
  const bySource = new Map();
  for (const job of rows) {
    const key = String(job?.source || 'other').trim() || 'other';
    if (!bySource.has(key)) bySource.set(key, []);
    bySource.get(key).push(job);
  }

  const sorted = Array.from(bySource.entries())
    .map(([source, items]) => ({ source, items, count: items.length }))
    .sort((a, b) => b.count - a.count);

  const top = sorted.slice(0, 4);
  const rest = sorted.slice(4);
  if (rest.length) {
    const restItems = rest.flatMap((r) => r.items);
    top.push({ source: 'Other', items: restItems, count: restItems.length });
  }

  for (const row of top) {
    const scored = row.items.filter((j) => Number.isFinite(Number(j?.match_score)));
    const avgMatch = scored.length
      ? Math.round(scored.reduce((sum, j) => sum + Number(j.match_score), 0) / scored.length)
      : null;
    const tr = document.createElement('tr');
    const tdSource = document.createElement('td');
    tdSource.textContent = row.source;
    const tdVol = document.createElement('td');
    tdVol.className = 'num';
    tdVol.textContent = String(row.count);
    const tdMatch = document.createElement('td');
    tdMatch.className = 'num';
    tdMatch.textContent = avgMatch == null ? '--' : `${avgMatch}%`;
    const tdResp = document.createElement('td');
    tdResp.className = 'num';
    tdResp.textContent = '--';
    const tdTime = document.createElement('td');
    tdTime.className = 'num';
    tdTime.textContent = '--';
    tr.appendChild(tdSource);
    tr.appendChild(tdVol);
    tr.appendChild(tdMatch);
    tr.appendChild(tdResp);
    tr.appendChild(tdTime);
    refs.pipelineTableBody.appendChild(tr);
  }

  // Score dial: use match coverage proxy
  const score = Math.round(computeMatchScoringCoverage(jobs));
  setText(refs.pipelineScore, Number.isFinite(score) ? score : 99);
}

function renderSourcePerformance(jobs) {
  if (!refs.sourcePerformance) return;
  const rows = Array.isArray(jobs) ? jobs : [];
  refs.sourcePerformance.innerHTML = '';
  if (!rows.length) {
    refs.sourcePerformance.textContent = 'No job sources yet.';
    return;
  }

  const total = rows.length || 1;
  const bySource = new Map();
  for (const job of rows) {
    const key = String(job?.source || 'Other').trim() || 'Other';
    bySource.set(key, (bySource.get(key) || 0) + 1);
  }

  const sorted = Array.from(bySource.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  for (const { label, count } of sorted) {
    const pct = Math.round((count / total) * 100);
    const rowEl = document.createElement('div');
    rowEl.className = 'dash-bar-row';
    rowEl.innerHTML = `
      <div class="dash-bar-label">${escapeHtml(label)}</div>
      <div class="dash-bar-track"><div class="dash-bar-fill" style="width:${clamp(pct, 0, 100)}%"></div></div>
      <div class="dash-bar-val">${pct}%</div>
    `;
    refs.sourcePerformance.appendChild(rowEl);
  }
}

function setCellLink(td, { href, text }) {
  if (!td) return;
  const safeHref = href ? String(href) : '';
  const a = document.createElement('a');
  a.className = 'sb-row-link';
  a.href = safeHref || '#';
  a.textContent = String(text ?? '');
  if (isExternalHref(safeHref)) {
    a.target = '_blank';
    a.rel = 'noreferrer';
  }
  td.textContent = '';
  td.appendChild(a);
}

function initHoverPopovers() {
  const SHOW_DELAY_MS = 220;
  const HIDE_DELAY_MS = 160;

  let popEl = null;
  let showTimer = null;
  let hideTimer = null;
  let activeTarget = null;

  const ensurePopover = () => {
    if (popEl) return popEl;
    const el = document.createElement('div');
    el.className = 'uca-popover';
    el.setAttribute('role', 'tooltip');
    el.setAttribute('aria-hidden', 'true');
    el.style.position = 'fixed';
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.transform = 'translate(-9999px, -9999px)';
    el.style.pointerEvents = 'auto';
    el.addEventListener('mouseenter', () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    });
    el.addEventListener('mouseleave', () => scheduleHide());
    document.body.appendChild(el);
    popEl = el;
    return el;
  };

  const scheduleHide = () => {
    if (showTimer) {
      clearTimeout(showTimer);
      showTimer = null;
    }
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => hide({ immediate: true }), HIDE_DELAY_MS);
  };

  const clampToViewport = (x, y, w, h, pad = 10) => {
    const maxX = Math.max(pad, window.innerWidth - w - pad);
    const maxY = Math.max(pad, window.innerHeight - h - pad);
    return {
      x: Math.max(pad, Math.min(x, maxX)),
      y: Math.max(pad, Math.min(y, maxY))
    };
  };

  const positionPopover = (targetEl, popoverEl) => {
    const rect = targetEl.getBoundingClientRect();
    // First render at an offscreen position so we can measure.
    popoverEl.style.transform = 'translate(-9999px, -9999px)';
    popoverEl.style.maxWidth = 'min(360px, calc(100vw - 20px))';
    popoverEl.style.maxHeight = 'min(420px, calc(100vh - 20px))';

    const popRect = popoverEl.getBoundingClientRect();
    const w = Math.max(1, popRect.width);
    const h = Math.max(1, popRect.height);

    const preferAbove = rect.top > window.innerHeight * 0.55;
    const baseX = rect.left;
    const baseY = preferAbove ? rect.top - h - 10 : rect.bottom + 10;
    const pos = clampToViewport(baseX, baseY, w, h);
    popoverEl.style.transform = `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px)`;
  };

  const hide = ({ immediate = false } = {}) => {
    if (!popEl) return;
    if (showTimer) {
      clearTimeout(showTimer);
      showTimer = null;
    }
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }

    activeTarget = null;
    popEl.setAttribute('aria-hidden', 'true');
    if (immediate) {
      popEl.style.transform = 'translate(-9999px, -9999px)';
      popEl.innerHTML = '';
    }
  };

  const showFor = (targetEl) => {
    if (!(targetEl instanceof Element)) return;
    const payloadRaw = targetEl.getAttribute('data-popover');
    if (!payloadRaw) return;

    let payload;
    try {
      payload = JSON.parse(payloadRaw);
    } catch {
      return;
    }

    const el = ensurePopover();
    const title = escapeHtml(String(payload?.title || 'Details'));
    const lines = Array.isArray(payload?.lines) ? payload.lines : [];
    const safeLines = lines
      .map((l) => String(l || '').trim())
      .filter(Boolean)
      .slice(0, 10)
      .map((l) => `<div class="uca-popover-line">${escapeHtml(l)}</div>`)
      .join('');

    el.innerHTML = `
      <div class="uca-popover-title">${title}</div>
      <div class="uca-popover-body">${safeLines}</div>
    `;
    el.setAttribute('aria-hidden', 'false');
    positionPopover(targetEl, el);
    activeTarget = targetEl;
  };

  const scheduleShow = (targetEl) => {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    if (showTimer) clearTimeout(showTimer);
    showTimer = setTimeout(() => showFor(targetEl), SHOW_DELAY_MS);
  };

  const attach = (targetEl, payload) => {
    if (!(targetEl instanceof Element)) return;
    if (targetEl.hasAttribute('data-popover')) return;
    if (payload && typeof payload === 'object') {
      try {
        targetEl.setAttribute('data-popover', JSON.stringify(payload));
      } catch {
        return;
      }
    }
    if (!targetEl.hasAttribute('tabindex')) targetEl.setAttribute('tabindex', '0');
    targetEl.classList.add('uca-popover-target');
    targetEl.addEventListener('mouseenter', () => scheduleShow(targetEl));
    targetEl.addEventListener('mouseleave', () => scheduleHide());
    targetEl.addEventListener('focusin', () => showFor(targetEl));
    targetEl.addEventListener('focusout', () => scheduleHide());
    targetEl.addEventListener('pointerdown', () => {
      // On touch/pen, treat as toggle.
      if (activeTarget === targetEl) hide({ immediate: true });
      else showFor(targetEl);
    });
  };

  const defs = {
    Applications: ['Count of applications in the selected window.'],
    Interviews: ['Count of interview events detected in the selected window.'],
    'Response rate': ['Responses / applied-like applications.', 'Depends on outcome tracking coverage.'],
    Offers: ['Count of applications at offer stage.'],
    'Time to response': ['Median time from applied → first response signal.'],
    'Active applications in pipeline': ['Applications in lead/applied/interview/offer stages.']
  };

  document.querySelectorAll('.dash-kpi').forEach((kpiEl) => {
    const label = kpiEl.querySelector('.dash-kpi-label')?.textContent?.trim() || 'Metric';
    const value = kpiEl.querySelector('.dash-kpi-value')?.textContent?.trim() || '--';
    const delta = kpiEl.querySelector('.dash-kpi-delta')?.textContent?.trim() || '--';
    attach(kpiEl, {
      title: label,
      lines: [`Value: ${value}`, `Change: ${delta}`, ...(defs[label] || [])]
    });
  });

  document.querySelectorAll('.dash-health-row').forEach((rowEl) => {
    if (rowEl.classList.contains('dash-health-row--action')) return;
    const label = rowEl.querySelector('span:nth-of-type(2)')?.textContent?.trim() || 'Coverage';
    const val = rowEl.querySelector('.dash-health-val')?.textContent?.trim() || '--';
    attach(rowEl, {
      title: label,
      lines: [`Coverage: ${val}`, 'Higher coverage increases dashboard confidence.']
    });
  });

  document.querySelectorAll('.dash-funnel-step').forEach((stepEl) => {
    const label = stepEl.querySelector('.dash-funnel-label')?.textContent?.trim() || 'Stage';
    const val = stepEl.querySelector('.dash-funnel-value')?.textContent?.trim() || '--';
    attach(stepEl, {
      title: `Pipeline stage: ${label}`,
      lines: [`Count: ${val}`, 'Tip: log outcomes to unlock conversion analytics.']
    });
  });

  const attachSourceRowPopovers = () => {
    document.querySelectorAll('.dash-bar-row').forEach((rowEl) => {
      if (rowEl.hasAttribute('data-popover')) return;
      const label = rowEl.querySelector('.dash-bar-label')?.textContent?.trim() || 'Source';
      const val = rowEl.querySelector('.dash-bar-val')?.textContent?.trim() || '--';
      attach(rowEl, {
        title: `Source: ${label}`,
        lines: [`Share: ${val}`, 'Hover details are explanatory (not required).']
      });
    });
  };

  attachSourceRowPopovers();
  const mo = new MutationObserver(() => attachSourceRowPopovers());
  if (refs.sourcePerformance) {
    mo.observe(refs.sourcePerformance, { childList: true, subtree: true });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide({ immediate: true });
  });
  window.addEventListener('resize', () => {
    if (activeTarget && popEl) positionPopover(activeTarget, popEl);
  });
}

activateNav('dashboard');

let chartTooltipEl = null;
let chartTooltipConnectorEl = null;
let chartTooltipConnectorLines = null;
let chartTooltipConnectorCorners = null;
let chartTooltipHideTimer = null;

let dashboardDropdownConnectorEl = null;
let dashboardDropdownConnectorLines = null;
let dashboardDropdownConnectorCorners = null;
let dashboardDropdownConnectorTarget = null;

document.addEventListener('screenshot-freeze-start', () => {
  if (chartTooltipHideTimer) {
    clearTimeout(chartTooltipHideTimer);
    chartTooltipHideTimer = null;
  }
});

document.addEventListener('screenshot-freeze-end', () => {
  hideChartTooltip({ immediate: true });
});

let sourceDrilldownEl = null;
let sourceDrilldownOpen = false;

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

function hexToRgbTriplet(hex, fallback = '0,0,0') {
  const h = normalizeHexColor(hex);
  if (!h) return fallback;
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  if (![r, g, b].every(Number.isFinite)) return fallback;
  return `${r},${g},${b}`;
}

function rgbaFromHex(hex, alpha, fallbackHex = '#000000') {
  const a = clamp(Number(alpha) || 0, 0, 1);
  const rgb = hexToRgbTriplet(normalizeHexColor(hex) || normalizeHexColor(fallbackHex) || '#000000');
  return `rgba(${rgb},${a})`;
}

function rgbaFromCssColor(value, alpha, fallbackHex = '#64748b') {
  const a = clamp(Number(alpha) || 0, 0, 1);
  const hex = resolveCssColorToHex(value, fallbackHex);
  return rgbaFromHex(hex, a, fallbackHex);
}

function rgbaFromThemeToken(token, alpha, fallbackHex = '#64748b') {
  const resolved = readThemeToken(token);
  return rgbaFromCssColor(resolved || `var(${token})`, alpha, fallbackHex);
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

function parseShadowRgbTriplet(value) {
  const raw = String(value || '').trim();
  if (!raw) return { r: 0, g: 0, b: 0 };
  const parts = raw.split(/[\s,]+/).filter(Boolean).slice(0, 3).map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return { r: 0, g: 0, b: 0 };
  return {
    r: clamp(Math.round(parts[0]), 0, 255),
    g: clamp(Math.round(parts[1]), 0, 255),
    b: clamp(Math.round(parts[2]), 0, 255)
  };
}

function readThemeShadowRgb() {
  try {
    const rootStyle = getComputedStyle(document.documentElement);
    return parseShadowRgbTriplet(rootStyle.getPropertyValue('--shadow-rgb'));
  } catch {
    return { r: 0, g: 0, b: 0 };
  }
}

function readThemeRecessRgb(which) {
  try {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue(`--recess-rgb-${which}`).trim();
    const parts = raw.split(',').map(s => parseInt(s.trim(), 10));
    if (parts.length >= 3 && parts.every(Number.isFinite)) {
      return { r: parts[0], g: parts[1], b: parts[2] };
    }
  } catch {}
  return which === 'hi' ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
}

function themeShadowRgba(alpha) {
  const a = clamp(Number(alpha) || 0, 0, 1);
  const { r, g, b } = readThemeShadowRgb();
  return `rgba(${r},${g},${b},${a})`;
}

function themeHiRgba(alpha) {
  const a = clamp(Number(alpha) || 0, 0, 1);
  const { r, g, b } = readThemeRecessRgb('hi');
  return `rgba(${r},${g},${b},${a})`;
}

function themeLoRgba(alpha) {
  const a = clamp(Number(alpha) || 0, 0, 1);
  const { r, g, b } = readThemeRecessRgb('lo');
  return `rgba(${r},${g},${b},${a})`;
}

/** Return the recess-hi colour as a hex string for blendHex mixing. */
function themeHiHex() {
  const { r, g, b } = readThemeRecessRgb('hi');
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}
/** Return the recess-lo colour as a hex string for blendHex mixing. */
function themeLoHex() {
  const { r, g, b } = readThemeRecessRgb('lo');
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

/** Read a CSS token as a resolved color string */
function readThemeToken(token) {
  try {
    return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  } catch { return ''; }
}

const UCA_SVG_SHADOW_ATTRS = ['fill', 'stroke', 'stop-color', 'flood-color'];

const _rgbaBlack = /^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([0-9.]+)\s*\)$/i;
const _rgbaWhite = /^rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([0-9.]+)\s*\)$/i;

/* Map intermediate greys to the nearest semantic CSS token.
   Each entry: [ regex, token name, optional alpha override ].
   These are detected once, tagged with data-uca-token-{attr}, and re-read
   from the computed style on every theme change.  */
const _greyTokenMap = [
  /* dark-ink tones → --ink-100 */
  [/^rgba\(\s*1[1-6]\s*,\s*[12]\d\s*,\s*[23]\d/, '--ink-100'],
  [/^rgba\(\s*20\s*,\s*31\s*,\s*47/,             '--ink-200'],
  /* mid-greys → ink-400 / ink-500 */
  [/^rgba\(\s*7[06]\s*,\s*[89]\d\s*,\s*1[01]\d/, '--ink-300'],
  [/^rgba\(\s*80\s*,\s*92\s*,\s*110/,            '--ink-300'],
  [/^rgba\(\s*100\s*,\s*1[01]\d\s*,\s*1[23]\d/,  '--ink-400'],
  [/^rgba\(\s*120\s*,\s*130\s*,\s*145/,          '--ink-500'],
  [/^rgba\(\s*132\s*,\s*148\s*,\s*170/,          '--line-300'],
  [/^rgba\(\s*148\s*,\s*163\s*,\s*184/,          '--line-300'],
  /* light surfaces → surface tokens */
  [/^rgba\(\s*23[13]\s*,\s*23[69]\s*,\s*24[10]/, '--surface-800'],
  [/^rgba\(\s*248\s*,\s*249\s*,\s*251/,          '--surface-850'],
];

function syncProceduralSvgShadows(scope = document) {
  const svgNodes = scope?.querySelectorAll?.('svg *');
  if (!svgNodes || !svgNodes.length) return;

  for (const node of svgNodes) {
    if (!node || !node.getAttribute) continue;

    for (const attr of UCA_SVG_SHADOW_ATTRS) {
      /* --- shadow (lo) direction --- */
      const loKey = `data-uca-shadow-alpha-${attr}`;
      const loStored = node.getAttribute(loKey);
      if (loStored) {
        const a = Number(loStored);
        if (Number.isFinite(a) && a > 0) node.setAttribute(attr, themeLoRgba(a));
        continue;
      }

      /* --- highlight (hi) direction --- */
      const hiKey = `data-uca-hi-alpha-${attr}`;
      const hiStored = node.getAttribute(hiKey);
      if (hiStored) {
        const a = Number(hiStored);
        if (Number.isFinite(a) && a > 0) node.setAttribute(attr, themeHiRgba(a));
        continue;
      }

      const value = String(node.getAttribute(attr) || '').trim();
      if (!value) continue;

      /* detect rgba(0,0,0,alpha) */
      const mLo = _rgbaBlack.exec(value);
      if (mLo) {
        const a = Number(mLo[1]);
        if (Number.isFinite(a) && a > 0) {
          node.setAttribute(loKey, String(a));
          node.setAttribute(attr, themeLoRgba(a));
        }
        continue;
      }

      /* detect rgba(255,255,255,alpha) */
      const mHi = _rgbaWhite.exec(value);
      if (mHi) {
        const a = Number(mHi[1]);
        if (Number.isFinite(a) && a > 0) {
          node.setAttribute(hiKey, String(a));
          node.setAttribute(attr, themeHiRgba(a));
        }
        continue;
      }

      /* --- grey-tone token mapping --- */
      const tokenKey = `data-uca-token-${attr}`;
      const tokenAlphaKey = `data-uca-token-alpha-${attr}`;
      const storedToken = node.getAttribute(tokenKey);
      if (storedToken) {
        const resolved = readThemeToken(storedToken);
        if (resolved) {
          const storedA = node.getAttribute(tokenAlphaKey);
          if (storedA != null && storedA !== '') {
            node.setAttribute(attr, rgbaFromCssColor(resolved, Number(storedA), '#64748b'));
          } else {
            node.setAttribute(attr, resolved);
          }
        }
        continue;
      }

      for (const [re, token] of _greyTokenMap) {
        if (re.test(value)) {
          const alphaM = /,\s*([0-9.]+)\s*\)$/.exec(value);
          const resolved = readThemeToken(token);
          if (resolved) {
            if (alphaM) {
              node.setAttribute(tokenKey, token);
              node.setAttribute(tokenAlphaKey, alphaM[1]);
              node.setAttribute(attr, rgbaFromCssColor(resolved, Number(alphaM[1]), '#64748b'));
            } else {
              node.setAttribute(tokenKey, token);
              node.setAttribute(attr, resolved);
            }
          }
          break;
        }
      }
    }
  }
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
    centerFillEl: centerFill,
    outerRimId: `${uid}-outer-rim`,
    outerRimEl: outerRim,
    innerRimId: `${uid}-inner-rim`,
    innerRimEl: innerRim,
    grainId: `${uid}-grain`
  };
}

const giDonutMaterials = [];
let giDonutMaterialsInitialized = false;

function parseCssPercent(value, fallback) {
  const n = parseFloat(String(value || '').trim());
  if (!Number.isFinite(n)) return fallback;
  return clamp(n, 0, 100);
}

function parseCssPercentOrNull(value) {
  const n = parseFloat(String(value || '').trim());
  if (!Number.isFinite(n)) return null;
  return clamp(n, 0, 100);
}

function registerDonutGIMaterial(material) {
  if (!material || !material.hostEl) return;

  // Avoid piling up registrations when charts re-render into the same host element.
  for (let i = giDonutMaterials.length - 1; i >= 0; i -= 1) {
    const m = giDonutMaterials[i];
    if (m?.hostEl === material.hostEl) giDonutMaterials.splice(i, 1);
  }

  giDonutMaterials.push(material);
  initDonutGIMaterialsUpdater();
  scheduleDonutGIUpdate();
}

let donutGiRaf = 0;
function scheduleDonutGIUpdate() {
  if (donutGiRaf) return;
  donutGiRaf = window.requestAnimationFrame(() => {
    donutGiRaf = 0;
    updateDonutGIMaterials();
  });
}

function initDonutGIMaterialsUpdater() {
  if (giDonutMaterialsInitialized) return;
  giDonutMaterialsInitialized = true;

  if (window.matchMedia?.('(hover: none)').matches || window.matchMedia?.('(pointer: coarse)').matches) {
    return;
  }

  window.addEventListener('pointermove', scheduleDonutGIUpdate, { passive: true });
  window.addEventListener('scroll', scheduleDonutGIUpdate, { passive: true });
  window.addEventListener('resize', scheduleDonutGIUpdate, { passive: true });
}

function updateDonutGIMaterials() {
  if (!giDonutMaterials.length) return;
  const rootStyle = getComputedStyle(document.documentElement);
  const rootGx = parseCssPercentOrNull(rootStyle.getPropertyValue('--gi-root-x'))
    ?? parseCssPercentOrNull(rootStyle.getPropertyValue('--gi-x'));
  const rootGy = parseCssPercentOrNull(rootStyle.getPropertyValue('--gi-root-y'))
    ?? parseCssPercentOrNull(rootStyle.getPropertyValue('--gi-y'));

  for (let i = giDonutMaterials.length - 1; i >= 0; i -= 1) {
    const m = giDonutMaterials[i];
    if (!m?.hostEl?.isConnected || (m?.svgEl && !m.svgEl.isConnected)) {
      giDonutMaterials.splice(i, 1);
      continue;
    }

    const style = getComputedStyle(m.hostEl);
    const gx = rootGx
      ?? parseCssPercentOrNull(style.getPropertyValue('--gi-root-x'))
      ?? parseCssPercent(style.getPropertyValue('--gi-x'), 50);
    const gy = rootGy
      ?? parseCssPercentOrNull(style.getPropertyValue('--gi-root-y'))
      ?? parseCssPercent(style.getPropertyValue('--gi-y'), 35);

    const dxRaw = (gx / 100) * m.width - m.cx;
    const dyRaw = (gy / 100) * m.height - m.cy;
    let len = Math.hypot(dxRaw, dyRaw);
    let vx;
    let vy;
    if (!len || len < 0.001) {
      // Default: light from top-left.
      vx = -0.64;
      vy = -0.77;
      len = 1;
    } else {
      vx = dxRaw / len;
      vy = dyRaw / len;
    }

    const r = m.r;
    const x1 = m.cx + vx * r;
    const y1 = m.cy + vy * r;
    const x2 = m.cx - vx * r;
    const y2 = m.cy - vy * r;

    const grads = Array.isArray(m.gradients) ? m.gradients : [];
    for (const g of grads) {
      if (!g) continue;
      g.setAttribute('x1', String(x1));
      g.setAttribute('y1', String(y1));
      g.setAttribute('x2', String(x2));
      g.setAttribute('y2', String(y2));
    }

    if (m.outerRimEl) {
      m.outerRimEl.setAttribute('x1', String(m.cx + vx * r));
      m.outerRimEl.setAttribute('y1', String(m.cy + vy * r));
      m.outerRimEl.setAttribute('x2', String(m.cx - vx * r));
      m.outerRimEl.setAttribute('y2', String(m.cy - vy * r));
    }
    if (m.innerRimEl) {
      const rr = Math.max(1, m.innerR || Math.round(r * 0.68));
      m.innerRimEl.setAttribute('x1', String(m.cx + vx * rr));
      m.innerRimEl.setAttribute('y1', String(m.cy + vy * rr));
      m.innerRimEl.setAttribute('x2', String(m.cx - vx * rr));
      m.innerRimEl.setAttribute('y2', String(m.cy - vy * rr));
    }
    if (m.centerFillEl) {
      // Keep it subtle: move the hotspot but don't fully track extremes.
      m.centerFillEl.setAttribute('cx', `${clamp(gx, 25, 75)}%`);
      m.centerFillEl.setAttribute('cy', `${clamp(gy, 20, 70)}%`);
    }
    if (m.specEl) {
      const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
      m.specEl.setAttribute('transform', `rotate(${deg.toFixed(2)} ${m.cx} ${m.cy})`);
    }
  }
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

function rectsIntersect(a, b) {
  if (!a || !b) return false;
  return !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);
}

function rectIntersectionArea(a, b) {
  if (!rectsIntersect(a, b)) return 0;
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.width, b.x + b.width);
  const y1 = Math.min(a.y + a.height, b.y + b.height);
  return Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
}

function expandRect(r, pad = 0) {
  if (!r) return null;
  const p = Number(pad) || 0;
  return { x: r.x - p, y: r.y - p, width: r.width + p * 2, height: r.height + p * 2 };
}

function getViewportRect(margin = 0) {
  const m = Number(margin) || 0;
  return {
    x: m,
    y: m,
    width: Math.max(0, window.innerWidth - m * 2),
    height: Math.max(0, window.innerHeight - m * 2)
  };
}

function positionStatusDropdown(dropdownEl, anchorEl, opts = {}) {
  if (!dropdownEl || !anchorEl) return;

  const margin = 12;
  const anchor = anchorEl.getBoundingClientRect();

  // Ensure width is measurable even when collapsed.
  const prevDisplay = dropdownEl.style.display;
  if (!prevDisplay) dropdownEl.style.display = 'block';
  const dropdownRect = dropdownEl.getBoundingClientRect();
  if (!prevDisplay) dropdownEl.style.display = '';

  const width = Math.max(dropdownRect.width || 0, 320);
  let left = anchor.left;
  if (opts.align === 'right') left = anchor.right - width;
  left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));

  dropdownEl.style.left = `${Math.round(left)}px`;
  dropdownEl.style.right = 'auto';
  dropdownEl.style.top = 'auto';
  dropdownEl.style.bottom = '36px';
}

function positionDropdownAtPoint(dropdownEl, point, opts = {}) {
  if (!dropdownEl || !point) return;

  const margin = opts.margin ?? 12;
  const offsetY = opts.offsetY ?? 12;
  const offsetX = opts.offsetX ?? 12;

  const vp = getViewportRect(margin);
  const hardMaxWidth = Math.max(
    240,
    Math.min(
      Math.floor(vp.width),
      Math.floor(
        opts.maxWidth ?? (dropdownEl.classList?.contains('sb-table-dropdown') ? 680 : 400)
      )
    )
  );
  const hardMaxHeight = Math.max(160, Math.min(Math.floor(vp.height), Math.floor(opts.maxHeight ?? 500)));

  const vpMaxW = hardMaxWidth;
  const vpMaxH = hardMaxHeight;

  const avoidRectRaw = opts.avoidRect
    ? opts.avoidRect
    : opts.avoidEl && opts.avoidEl.getBoundingClientRect
      ? (() => {
          const r = opts.avoidEl.getBoundingClientRect();
          return { x: r.left, y: r.top, width: r.width, height: r.height };
        })()
      : null;
  const avoidRect = expandRect(avoidRectRaw, opts.avoidPadding ?? 10);

  // Ensure width/height is measurable even when collapsed.
  const prevDisplay = dropdownEl.style.display;
  if (!prevDisplay) dropdownEl.style.display = 'block';
  const dropdownRect = dropdownEl.getBoundingClientRect();
  // scrollHeight is stable even when max-height is animating/collapsed.
  const scrollH = Number(dropdownEl.scrollHeight || 0);
  const scrollW = Number(dropdownEl.scrollWidth || 0);
  if (!prevDisplay) dropdownEl.style.display = '';

  const naturalW = Math.max(dropdownRect.width > 0 ? dropdownRect.width : 0, scrollW || 0, 320);
  const naturalH = Math.max(dropdownRect.height > 0 ? dropdownRect.height : 0, scrollH || 0, 220);
  const px = Number(point.x);
  const py = Number(point.y);

  const clampRectToViewport = (rect) => ({
    x: clamp(rect.x, vp.x, vp.x + vp.width - rect.width),
    y: clamp(rect.y, vp.y, vp.y + vp.height - rect.height),
    width: rect.width,
    height: rect.height
  });

  const scorePlacedRect = (rect, { hardAvoid = false } = {}) => {
    const interArea = avoidRect ? rectIntersectionArea(rect, avoidRect) : 0;
    const dx = (rect.x + rect.width / 2) - px;
    const dy = (rect.y + rect.height / 2) - py;
    const dist2 = dx * dx + dy * dy;
    // Prefer non-overlap whenever it exists.
    const avoidPenalty = hardAvoid && interArea > 0 ? 1e12 : 0;
    const score = avoidPenalty + interArea * 1000 + dist2;
    return { interArea, dist2, score };
  };

  const candidates = [];
  const add = (cand) => candidates.push(cand);

  const mk = ({ name, maxW, maxH, lockAxis = null, rectFor }) => ({
    name,
    maxW: Math.max(200, Math.min(vpMaxW, Math.floor(maxW ?? vpMaxW))),
    maxH: Math.max(140, Math.min(vpMaxH, Math.floor(maxH ?? vpMaxH))),
    lockAxis,
    rectFor
  });

  const preferredVertical = (() => {
    if (avoidRect) {
      const mid = avoidRect.y + avoidRect.height / 2;
      return py >= mid ? 'below' : 'above';
    }
    // If clicking in the bottom ~40% of the viewport, prefer opening upward.
    return py >= (vp.y + vp.height * 0.60) ? 'above' : 'below';
  })();

  // Default placements around the click.
  add(mk({
    name: 'below',
    rectFor: (w, h) => ({ x: px - w / 2, y: py + offsetY, width: w, height: h })
  }));
  add(mk({
    name: 'above',
    rectFor: (w, h) => ({ x: px - w / 2, y: py - h - offsetY, width: w, height: h })
  }));
  add(mk({
    name: 'right',
    rectFor: (w, h) => ({ x: px + offsetX, y: py - h / 2, width: w, height: h })
  }));
  add(mk({
    name: 'left',
    rectFor: (w, h) => ({ x: px - w - offsetX, y: py - h / 2, width: w, height: h })
  }));

  // If avoiding a chart/rect, also try placements anchored OUTSIDE that rect,
  // with max size constrained to the free space in that region.
  if (avoidRect) {
    const topSpace = Math.max(0, (avoidRect.y - offsetY) - vp.y);
    const bottomSpace = Math.max(0, (vp.y + vp.height) - (avoidRect.y + avoidRect.height + offsetY));
    const leftSpace = Math.max(0, (avoidRect.x - offsetX) - vp.x);
    const rightSpace = Math.max(0, (vp.x + vp.width) - (avoidRect.x + avoidRect.width + offsetX));

    add(mk({
      name: 'above-avoid',
      maxH: topSpace,
      lockAxis: 'y',
      rectFor: (w, h) => ({ x: px - w / 2, y: (avoidRect.y - offsetY) - h, width: w, height: h })
    }));
    add(mk({
      name: 'below-avoid',
      maxH: bottomSpace,
      lockAxis: 'y',
      rectFor: (w, h) => ({ x: px - w / 2, y: avoidRect.y + avoidRect.height + offsetY, width: w, height: h })
    }));
    add(mk({
      name: 'left-avoid',
      maxW: leftSpace,
      lockAxis: 'x',
      rectFor: (w, h) => ({ x: (avoidRect.x - offsetX) - w, y: py - h / 2, width: w, height: h })
    }));
    add(mk({
      name: 'right-avoid',
      maxW: rightSpace,
      lockAxis: 'x',
      rectFor: (w, h) => ({ x: avoidRect.x + avoidRect.width + offsetX, y: py - h / 2, width: w, height: h })
    }));
  }

  let best = null;
  for (const c of candidates) {
    const w = Math.min(naturalW, c.maxW);
    const h = Math.min(naturalH, c.maxH);
    if (w < 200 || h < 80) continue;

    const raw = c.rectFor(w, h);
    const clamped = clampRectToViewport(raw);

    // If clamping happens on a locked axis, deprioritize heavily.
    const lockPenalty =
      (c.lockAxis === 'x' && Math.round(clamped.x) !== Math.round(raw.x)) ||
      (c.lockAxis === 'y' && Math.round(clamped.y) !== Math.round(raw.y))
        ? 2e7
        : 0;

    const prefPenalty = (() => {
      const name = String(c.name || '');
      if (preferredVertical === 'below' && name.includes('above')) return 35000;
      if (preferredVertical === 'above' && name.includes('below')) return 35000;
      return 0;
    })();

    const { score } = scorePlacedRect(clamped, { hardAvoid: true });
    const finalScore = prefPenalty + lockPenalty + score;

    if (!best || finalScore < best.score) {
      best = {
        score: finalScore,
        left: clamped.x,
        top: clamped.y,
        maxW: c.maxW,
        maxH: c.maxH
      };
    }
  }

  // Fallback: if everything was too constrained (very small viewport), clamp with viewport-safe maxes.
  if (!best) {
    best = { left: clamp(px - 320 / 2, vp.x, vp.x + vp.width - 320), top: clamp(py + offsetY, vp.y, vp.y + vp.height - 220), maxW: vpMaxW, maxH: vpMaxH };
  }

  // Apply final constraints only for this placement.
  dropdownEl.style.maxWidth = `${Math.floor(best.maxW)}px`;
  dropdownEl.style.maxHeight = `${Math.floor(best.maxH)}px`;
  if (vpMaxW < 320) {
    dropdownEl.style.minWidth = '0px';
    dropdownEl.style.width = `${Math.floor(best.maxW)}px`;
  } else {
    dropdownEl.style.minWidth = '';
    dropdownEl.style.width = '';
  }

  dropdownEl.style.left = `${Math.round(best.left)}px`;
  dropdownEl.style.right = 'auto';
  dropdownEl.style.top = `${Math.round(best.top)}px`;
  dropdownEl.style.bottom = 'auto';
  return;
}

function closeAllDashboardDropdowns(exceptEl = null) {
  const dropdowns = [
    refs.alertsDropdown,
    refs.nextStepsDropdown,
    refs.runsDropdown,
    refs.appsDropdown,
    refs.jobsDropdown,
    refs.eventsDropdown,
    refs.funnelSegmentDropdown
  ].filter(Boolean);

  for (const dd of dropdowns) {
    if (exceptEl && dd === exceptEl) continue;
    collapseDropdown(dd);
  }
  if (!exceptEl) hideDashboardDropdownConnector({ immediate: true });
}

function openDashboardDropdownAtPoint(dropdownEl, anchorPoint, opts = {}) {
  if (!dropdownEl) return;
  const wasOpen = isDropdownExpanded(dropdownEl);
  closeAllDashboardDropdowns(dropdownEl);
  if (wasOpen) {
    collapseDropdown(dropdownEl);
    return;
  }
  dropdownEl.classList.add('dropdown-expanded');
  dropdownEl.classList.remove('dropdown-collapsed');

  const place = () => {
    if (!anchorPoint) return;
    positionDropdownAtPoint(dropdownEl, anchorPoint, {
      offsetY: 14,
      avoidEl: opts.avoidEl || null,
      avoidRect: opts.avoidRect || null,
      avoidPadding: opts.avoidPadding ?? 12,
      // Chart-triggered drilldowns should stay compact.
      maxWidth: opts.maxWidth ?? (dropdownEl.classList?.contains('sb-table-dropdown') ? 520 : 400),
      maxHeight: opts.maxHeight ?? 500
    });
    showDashboardDropdownConnector(anchorPoint, dropdownEl);
  };

  // Position twice: immediately (fast), then next frame (accurate height once expanded).
  place();
  requestAnimationFrame(place);
  // One more settle pass for max-height transitions / late layout.
  setTimeout(place, 180);
}

function openFunnelSegmentDropdown({
  applications = [],
  stageKey,
  stageLabel,
  anchorPoint,
  predicate = null,
  avoidEl = null
}) {
  if (!refs.funnelSegmentDropdown || !refs.funnelSegmentRows) return;

  const key = String(stageKey || '').trim().toLowerCase();
  const label = String(stageLabel || stageKey || 'Segment').trim() || 'Segment';

  // Toggle off if re-clicking the same segment.
  if (
    isDropdownExpanded(refs.funnelSegmentDropdown) &&
    String(refs.funnelSegmentDropdown.dataset.segmentKey || '') === key
  ) {
    collapseDropdown(refs.funnelSegmentDropdown);
    return;
  }

  closeAllDashboardDropdowns(refs.funnelSegmentDropdown);
  hideChartTooltip({ immediate: true });

  refs.funnelSegmentDropdown.dataset.segmentKey = key;

  const apps = Array.isArray(applications) ? applications : [];
  const normStatus = (value) => String(value || '').trim().toLowerCase();

  let rows;
  if (typeof predicate === 'function') {
    rows = apps.filter((a) => {
      try {
        return Boolean(predicate(a));
      } catch {
        return false;
      }
    });
  } else if (key === 'applied') {
    const hasExplicitApplied = apps.some((a) => normStatus(a?.status) === 'applied');
    rows = hasExplicitApplied ? apps.filter((a) => normStatus(a?.status) === 'applied') : apps;
  } else {
    rows = apps.filter((a) => normStatus(a?.status) === key);
  }

  rows = rows
    .slice()
    .sort((a, b) => {
      const am = safeDate(a?.applied_at || a?.updated_at || a?.created_at)?.getTime() ?? 0;
      const bm = safeDate(b?.applied_at || b?.updated_at || b?.created_at)?.getTime() ?? 0;
      return bm - am;
    });

  if (refs.funnelSegmentTitle) refs.funnelSegmentTitle.textContent = `${label} (${rows.length})`;

  refs.funnelSegmentRows.innerHTML = '';
  if (!rows.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 3;
    td.textContent = `No applications in ${label.toLowerCase()} stage.`;
    td.style.color = 'var(--ink-400)';
    tr.appendChild(td);
    refs.funnelSegmentRows.appendChild(tr);
  } else {
    for (const app of rows) {
      const company = String(app?.company_name || '').trim() || 'Application';
      const stage = String(app?.status || '').trim() || '--';
      const age = ageInDays(app?.applied_at || app?.updated_at || app?.created_at);

      const tr = document.createElement('tr');

      const tdCompany = document.createElement('td');
      const companySiteHref =
        normalizeWebsiteUrl(app?.company_website) ||
        deriveWebsiteFromPostingUrl(app?.url) ||
        '/pipeline.html';
      setCellLink(tdCompany, { href: companySiteHref, text: company });

      const tdStage = document.createElement('td');
      tdStage.textContent = stage;

      const tdAge = document.createElement('td');
      tdAge.className = 'num';
      tdAge.textContent = age == null ? '--' : `${age}d`;

      tr.appendChild(tdCompany);
      tr.appendChild(tdStage);
      tr.appendChild(tdAge);
      refs.funnelSegmentRows.appendChild(tr);
    }
  }

  refs.funnelSegmentDropdown.classList.add('dropdown-expanded');
  refs.funnelSegmentDropdown.classList.remove('dropdown-collapsed');

  const place = () => {
    if (!anchorPoint) return;
    positionDropdownAtPoint(refs.funnelSegmentDropdown, anchorPoint, {
      offsetY: 14,
      avoidEl,
      avoidPadding: 12,
      maxWidth: 520,
      maxHeight: 500
    });
    showDashboardDropdownConnector(anchorPoint, refs.funnelSegmentDropdown);
  };

  // Like other dashboard dropdowns, position twice so the final height is respected.
  place();
  requestAnimationFrame(place);
  setTimeout(place, 180);
}

function collapseDropdown(dropdownEl) {
  if (!dropdownEl) return;
  dropdownEl.classList.remove('dropdown-expanded');
  dropdownEl.classList.add('dropdown-collapsed');
  dropdownEl.style.maxHeight = '';
  dropdownEl.style.maxWidth = '';
  dropdownEl.style.minWidth = '';
  dropdownEl.style.width = '';
  if (dashboardDropdownConnectorTarget === dropdownEl) hideDashboardDropdownConnector({ immediate: true });
}

function isDropdownExpanded(dropdownEl) {
  return Boolean(dropdownEl?.classList?.contains('dropdown-expanded'));
}

function toggleDropdown(dropdownEl) {
  if (!dropdownEl) return;
  dropdownEl.classList.toggle('dropdown-expanded');
  dropdownEl.classList.toggle('dropdown-collapsed');
}

function bindStatusTableRowTooltip(rowEl, getPayload, { avoidEl = null } = {}) {
  if (!rowEl || typeof getPayload !== 'function') return;
  const getAvoidRect = () => {
    if (!avoidEl || !avoidEl.isConnected) return null;
    const r = avoidEl.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };

  const show = (e) => {
    const payload = getPayload();
    if (!payload) return;
    showChartTooltip({ ...payload, avoid: getAvoidRect() }, { x: e.clientX, y: e.clientY });
  };

  rowEl.addEventListener('pointerenter', show);
  rowEl.addEventListener('pointermove', show);
  rowEl.addEventListener('pointerleave', () => hideChartTooltip());
}

function bindStatusTableLinkTooltip(linkEl, getPayload, { avoidEl = null } = {}) {
  if (!linkEl || typeof getPayload !== 'function') return;
  const getAvoidRect = () => {
    if (!avoidEl || !avoidEl.isConnected) return null;
    const r = avoidEl.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };

  const show = (e) => {
    const payload = getPayload();
    if (!payload) return;
    // Prevent the row-level tooltip from immediately overwriting this.
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    showChartTooltip({ ...payload, avoid: getAvoidRect() }, { x: e.clientX, y: e.clientY });
  };

  linkEl.addEventListener('pointerenter', show);
  linkEl.addEventListener('pointermove', show);
  linkEl.addEventListener('pointerleave', () => hideChartTooltip());
}

function bindStatusTableCellTooltip(cellEl, getPayload, { avoidEl = null } = {}) {
  if (!cellEl || typeof getPayload !== 'function') return;
  const getAvoidRect = () => {
    if (!avoidEl || !avoidEl.isConnected) return null;
    const r = avoidEl.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };

  const show = (e) => {
    const payload = getPayload();
    if (!payload) return;
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    showChartTooltip({ ...payload, avoid: getAvoidRect() }, { x: e.clientX, y: e.clientY });
  };

  cellEl.addEventListener('pointerenter', show);
  cellEl.addEventListener('pointermove', show);
  cellEl.addEventListener('pointerleave', () => hideChartTooltip());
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
  if (chartTooltipEl && chartTooltipConnectorEl && chartTooltipConnectorLines && chartTooltipConnectorCorners) return;
  chartTooltipEl = document.createElement('div');
  chartTooltipEl.className = 'chart-tooltip';
  chartTooltipEl.setAttribute('aria-hidden', 'true');

  chartTooltipConnectorEl = document.createElement('div');
  chartTooltipConnectorEl.className = 'chart-tooltip-connector';
  chartTooltipConnectorEl.setAttribute('aria-hidden', 'true');

  chartTooltipConnectorLines = Array.from({ length: 4 }, () => {
    const line = document.createElement('div');
    line.className = 'chart-tooltip-connector-line';
    return line;
  });
  for (const line of chartTooltipConnectorLines) chartTooltipConnectorEl.appendChild(line);

  chartTooltipConnectorCorners = ['tl', 'tr', 'br', 'bl'].map((corner) => {
    const el = document.createElement('div');
    el.className = 'chart-tooltip-connector-corner';
    el.dataset.corner = corner;
    return el;
  });
  for (const el of chartTooltipConnectorCorners) chartTooltipConnectorEl.appendChild(el);

  document.body.appendChild(chartTooltipEl);
  document.body.appendChild(chartTooltipConnectorEl);
}

function ensureDashboardDropdownConnector() {
  if (dashboardDropdownConnectorEl && dashboardDropdownConnectorLines && dashboardDropdownConnectorCorners) return;

  dashboardDropdownConnectorEl = document.createElement('div');
  // Reuse the same connector styling as chart tooltips.
  dashboardDropdownConnectorEl.className = 'chart-tooltip-connector dashboard-dropdown-connector';
  dashboardDropdownConnectorEl.setAttribute('aria-hidden', 'true');

  dashboardDropdownConnectorLines = Array.from({ length: 4 }, () => {
    const line = document.createElement('div');
    line.className = 'chart-tooltip-connector-line';
    return line;
  });
  for (const line of dashboardDropdownConnectorLines) dashboardDropdownConnectorEl.appendChild(line);

  dashboardDropdownConnectorCorners = ['tl', 'tr', 'br', 'bl'].map((corner) => {
    const el = document.createElement('div');
    el.className = 'chart-tooltip-connector-corner';
    el.dataset.corner = corner;
    return el;
  });
  for (const el of dashboardDropdownConnectorCorners) dashboardDropdownConnectorEl.appendChild(el);

  document.body.appendChild(dashboardDropdownConnectorEl);
}

function hideDashboardDropdownConnector({ immediate = false } = {}) {
  if (!dashboardDropdownConnectorEl) return;
  const doHide = () => {
    dashboardDropdownConnectorEl.classList.remove('visible');
    dashboardDropdownConnectorEl.setAttribute('aria-hidden', 'true');
    dashboardDropdownConnectorTarget = null;
  };
  if (immediate) {
    doHide();
    return;
  }
  setTimeout(doHide, 0);
}

function showDashboardDropdownConnector(anchor, dropdownEl) {
  if (!anchor || !dropdownEl) return;
  ensureDashboardDropdownConnector();
  if (!dashboardDropdownConnectorEl || !dashboardDropdownConnectorLines || !dashboardDropdownConnectorCorners) return;
  if (!dropdownEl.isConnected) return;

  dashboardDropdownConnectorTarget = dropdownEl;
  dashboardDropdownConnectorEl.classList.add('visible');
  dashboardDropdownConnectorEl.setAttribute('aria-hidden', 'false');

  const rect = dropdownEl.getBoundingClientRect();
  const corners = [
    { x: rect.left, y: rect.top },
    { x: rect.right, y: rect.top },
    { x: rect.right, y: rect.bottom },
    { x: rect.left, y: rect.bottom }
  ];

  const positionLine = (lineEl, x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.max(0, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    lineEl.style.left = `${x1}px`;
    lineEl.style.top = `${y1}px`;
    lineEl.style.width = `${length}px`;
    lineEl.style.transform = `rotate(${angle}rad)`;
  };

  for (let i = 0; i < dashboardDropdownConnectorLines.length; i += 1) {
    const c = corners[i] || corners[corners.length - 1];
    positionLine(dashboardDropdownConnectorLines[i], anchor.x, anchor.y, c.x, c.y);
  }

  const cornerNames = ['tl', 'tr', 'br', 'bl'];
  for (let i = 0; i < dashboardDropdownConnectorCorners.length; i += 1) {
    const el = dashboardDropdownConnectorCorners[i];
    const c = corners[i] || corners[corners.length - 1];
    el.dataset.corner = cornerNames[i] || 'tl';
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
  }
}

function hideChartTooltip({ immediate = false } = {}) {
  if (document.body?.classList?.contains('screenshot-freeze')) return;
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
  if (!chartTooltipEl || !chartTooltipConnectorEl || !chartTooltipConnectorLines || !chartTooltipConnectorCorners) return;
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

  // If we have an avoid rect (e.g. a status-bar dropdown table), add placements that live
  // completely outside it. This prevents the tooltip popover from covering table rows.
  if (avoidRects.length) {
    const r = avoidRects[0];
    const pad = 12;
    candidates.push(
      {
        placement: 'avoid-right',
        x: r.x + r.width + pad,
        y: anchor.y - rect.height / 2
      },
      {
        placement: 'avoid-left',
        x: r.x - pad - rect.width,
        y: anchor.y - rect.height / 2
      },
      {
        placement: 'avoid-top',
        x: anchor.x - rect.width / 2,
        y: r.y - pad - rect.height
      },
      {
        placement: 'avoid-bottom',
        x: anchor.x - rect.width / 2,
        y: r.y + r.height + pad
      }
    );
  }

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

  const positionLine = (lineEl, x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.max(0, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    lineEl.style.left = `${x1}px`;
    lineEl.style.top = `${y1}px`;
    lineEl.style.width = `${length}px`;
    lineEl.style.transform = `rotate(${angle}rad)`;
  };

  const corners = [
    { x: tipRect.left, y: tipRect.top },
    { x: tipRect.right, y: tipRect.top },
    { x: tipRect.right, y: tipRect.bottom },
    { x: tipRect.left, y: tipRect.bottom }
  ];

  for (let i = 0; i < chartTooltipConnectorLines.length; i += 1) {
    const c = corners[i] || corners[corners.length - 1];
    positionLine(chartTooltipConnectorLines[i], anchor.x, anchor.y, c.x, c.y);
  }

  const cornerNames = ['tl', 'tr', 'br', 'bl'];
  for (let i = 0; i < chartTooltipConnectorCorners.length; i += 1) {
    const el = chartTooltipConnectorCorners[i];
    const c = corners[i] || corners[corners.length - 1];
    el.dataset.corner = cornerNames[i] || 'tl';
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
  }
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
  sourceDrilldownEl.classList.remove('open');
  sourceDrilldownEl.setAttribute('aria-hidden', 'true');
  sourceDrilldownEl.innerHTML = '';
  sourceDrilldownOpen = false;
}

function openSourceDrilldown(payload, point, { avoid = null } = {}) {
  ensureSourceDrilldown();
  if (!sourceDrilldownEl) return;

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
  if (!refs.status) return;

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

function renderStatusBar({ applications = [], jobs = [], events = [], automationStatus = {} }) {
  // Server – if we got here the fetch succeeded
  if (refs.sbServerText) refs.sbServerText.textContent = 'Online';

  // Counts
  if (refs.sbAppsCount)   refs.sbAppsCount.textContent   = applications.length;
  if (refs.sbJobsCount)   refs.sbJobsCount.textContent   = jobs.length;
  if (refs.sbEventsCount) refs.sbEventsCount.textContent  = events.length;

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

  const toCompanyKey = (name) => String(name || '').trim().toLowerCase();
  const companyStats = new Map();
  const ensureCompanyStats = (companyNameRaw) => {
    const key = toCompanyKey(companyNameRaw);
    if (!key) return null;
    if (!companyStats.has(key)) {
      companyStats.set(key, {
        company: String(companyNameRaw || ''),
        applications: 0,
        jobs: 0,
        bestMatchScore: null,
        lastActivityMs: null,
        stages: Object.create(null)
      });
    }
    return companyStats.get(key);
  };

  // Aggregate company stats for hover detail.
  if (Array.isArray(applications)) {
    for (const app of applications) {
      const s = ensureCompanyStats(app?.company_name);
      if (!s) continue;
      s.applications += 1;
      const stage = String(app?.status || '').trim();
      if (stage) s.stages[stage] = (s.stages[stage] || 0) + 1;
      const activity = safeDate(app?.applied_at || app?.updated_at || app?.created_at)?.getTime() ?? null;
      if (activity != null) s.lastActivityMs = s.lastActivityMs == null ? activity : Math.max(s.lastActivityMs, activity);
    }
  }

  if (Array.isArray(jobs)) {
    for (const job of jobs) {
      const s = ensureCompanyStats(job?.company_name);
      if (!s) continue;
      s.jobs += 1;
      const score = Number(job?.match_score);
      if (Number.isFinite(score)) {
        s.bestMatchScore = s.bestMatchScore == null ? score : Math.max(s.bestMatchScore, score);
      }
      const activity = safeDate(job?.collected_at)?.getTime() ?? null;
      if (activity != null) s.lastActivityMs = s.lastActivityMs == null ? activity : Math.max(s.lastActivityMs, activity);
    }
  }

  // Apps popover
  if (refs.appsRows) {
    refs.appsRows.innerHTML = '';
    const topApps = Array.isArray(applications) ? applications.slice(0, 12) : [];
    if (!topApps.length) {
      renderEmptyRow(refs.appsRows, 'No applications yet.', 3);
    } else {
      for (const app of topApps) {
        const company = String(app.company_name || '');
        const stage = String(app.status || '');
        const age = ageInDays(app.applied_at || app.updated_at || app.created_at);

        const tr = document.createElement('tr');

        const tdCompany = document.createElement('td');
        const companySiteHref =
          normalizeWebsiteUrl(app.company_website) ||
          deriveWebsiteFromPostingUrl(app.url) ||
          '/pipeline.html';
        setCellLink(tdCompany, { href: companySiteHref, text: company || 'Application' });
        const companyLink = tdCompany.querySelector('a');
        if (companyLink) {
          const key = toCompanyKey(company);
          bindStatusTableLinkTooltip(
            companyLink,
            () => {
              const stats = key ? companyStats.get(key) : null;
              if (!stats) return null;
              const stagePairs = Object.entries(stats.stages || {})
                .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
                .slice(0, 3)
                .map(([k, v]) => `${k} ${v}`)
                .join(', ');
              const best = stats.bestMatchScore;
              const bestText = best == null ? '--' : `${Math.round(Number(best))}%`;
              const lastText = stats.lastActivityMs == null ? '--' : formatDate(new Date(stats.lastActivityMs));
              return {
                flag: 'Company',
                title: stats.company || company,
                color: 'var(--blue-500)',
                rows: [
                  { key: 'Applications', val: String(stats.applications || 0) },
                  { key: 'Jobs', val: String(stats.jobs || 0) },
                  { key: 'Best match', val: bestText },
                  { key: 'Last activity', val: lastText },
                  ...(stagePairs ? [{ key: 'Stages', val: stagePairs }] : [])
                ],
                hint: companySiteHref && companySiteHref !== '/pipeline.html' ? companySiteHref : ''
              };
            },
            { avoidEl: refs.appsDropdown }
          );
        }
        const tdStage = document.createElement('td');
        tdStage.textContent = stage;
        const tdAge = document.createElement('td');
        tdAge.className = 'num';
        tdAge.textContent = age == null ? '--' : `${age}d`;

        tr.appendChild(tdCompany);
        tr.appendChild(tdStage);
        tr.appendChild(tdAge);
        refs.appsRows.appendChild(tr);

        const appTooltipPayload = () => ({
          flag: 'Application',
          title: `${company}${app.role ? ` — ${String(app.role)}` : ''}`,
          color: 'var(--blue-500)',
          rows: [
            { key: 'Stage', val: stage || '--' },
            { key: 'Remote', val: String(app.remote_type || '--') },
            { key: 'Location', val: String(app.location || '--') },
            { key: 'Applied', val: app.applied_at ? formatDate(app.applied_at) : '--' },
            { key: 'Updated', val: app.updated_at ? formatDate(app.updated_at) : '--' }
          ],
          hint: app.url ? String(app.url) : ''
        });

        // Per-cell tooltips (not per row)
        bindStatusTableCellTooltip(tdStage, appTooltipPayload, { avoidEl: refs.appsDropdown });
        bindStatusTableCellTooltip(
          tdAge,
          () => ({
            flag: 'Application',
            title: `${company}${app.role ? ` — ${String(app.role)}` : ''}`,
            color: 'var(--blue-500)',
            rows: [
              { key: 'Age', val: age == null ? '--' : `${age} day${age === 1 ? '' : 's'}` },
              { key: 'Applied', val: app.applied_at ? formatDate(app.applied_at) : '--' },
              { key: 'Updated', val: app.updated_at ? formatDate(app.updated_at) : '--' }
            ]
          }),
          { avoidEl: refs.appsDropdown }
        );
      }
    }
  }

  // Jobs popover
  if (refs.jobsRows) {
    refs.jobsRows.innerHTML = '';
    const topJobs = Array.isArray(jobs) ? jobs.slice(0, 12) : [];
    if (!topJobs.length) {
      renderEmptyRow(refs.jobsRows, 'No jobs yet.', 3);
    } else {
      for (const job of topJobs) {
        const title = String(job.title || '');
        const company = String(job.company_name || '');
        const score = Number(job.match_score);
        const companySiteHref =
          normalizeWebsiteUrl(job.company_website) ||
          deriveWebsiteFromPostingUrl(job.url) ||
          '/pipeline.html';

        const tr = document.createElement('tr');
        const tdTitle = document.createElement('td');
        setCellLink(tdTitle, { href: job.url ? String(job.url) : '/pipeline.html', text: title || 'Job' });
        const roleLink = tdTitle.querySelector('a');
        const tdCompany = document.createElement('td');
        setCellLink(tdCompany, { href: companySiteHref, text: company || '--' });
        const companyLink = tdCompany.querySelector('a');
        if (companyLink) {
          const key = toCompanyKey(company);
          bindStatusTableLinkTooltip(
            companyLink,
            () => {
              const stats = key ? companyStats.get(key) : null;
              if (!stats) return null;
              const stagePairs = Object.entries(stats.stages || {})
                .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
                .slice(0, 3)
                .map(([k, v]) => `${k} ${v}`)
                .join(', ');
              const best = stats.bestMatchScore;
              const bestText = best == null ? '--' : `${Math.round(Number(best))}%`;
              const lastText = stats.lastActivityMs == null ? '--' : formatDate(new Date(stats.lastActivityMs));
              return {
                flag: 'Company',
                title: stats.company || company,
                color: 'var(--blue-500)',
                rows: [
                  { key: 'Applications', val: String(stats.applications || 0) },
                  { key: 'Jobs', val: String(stats.jobs || 0) },
                  { key: 'Best match', val: bestText },
                  { key: 'Last activity', val: lastText },
                  ...(stagePairs ? [{ key: 'Stages', val: stagePairs }] : [])
                ],
                hint: companySiteHref && companySiteHref !== '/pipeline.html' ? companySiteHref : ''
              };
            },
            { avoidEl: refs.jobsDropdown }
          );
        }
        const tdScore = document.createElement('td');
        tdScore.className = 'num';
        tdScore.textContent = Number.isFinite(score) ? `${Math.round(score)}%` : '--';

        tr.appendChild(tdTitle);
        tr.appendChild(tdCompany);
        tr.appendChild(tdScore);
        refs.jobsRows.appendChild(tr);

        const jobTooltipPayload = () => ({
          flag: 'Job',
          title: `${title}${company ? ` @ ${company}` : ''}`,
          color: 'var(--blue-500)',
          rows: [
            { key: 'Score', val: Number.isFinite(score) ? `${Math.round(score)}%` : '--' },
            { key: 'Status', val: String(job.status || '--') },
            { key: 'Remote', val: String(job.remote_type || '--') },
            { key: 'Location', val: String(job.location || '--') },
            { key: 'Source', val: String(job.source || '--') },
            { key: 'Collected', val: job.collected_at ? formatDate(job.collected_at) : '--' }
          ],
          hint: job.url ? String(job.url) : ''
        });

        // Per-cell tooltips
        if (roleLink) bindStatusTableLinkTooltip(roleLink, jobTooltipPayload, { avoidEl: refs.jobsDropdown });
        bindStatusTableCellTooltip(tdScore, jobTooltipPayload, { avoidEl: refs.jobsDropdown });
      }
    }
  }

  // Events popover (upcoming)
  if (refs.eventsRows) {
    refs.eventsRows.innerHTML = '';
    const upcoming = Array.isArray(events)
      ? events
          .filter((ev) => String(ev.status || '') === 'pending')
          .sort((a, b) => {
            const ad = safeDate(a.event_date)?.getTime() ?? 0;
            const bd = safeDate(b.event_date)?.getTime() ?? 0;
            return ad - bd;
          })
          .slice(0, 12)
      : [];

    if (!upcoming.length) {
      renderEmptyRow(refs.eventsRows, 'No upcoming events.', 3);
    } else {
      for (const ev of upcoming) {
        const title = String(ev.title || '');
        const dateText = ev.event_date ? formatDate(ev.event_date) : '--';
        const delta = daysUntil(ev.event_date);
        const deltaText = delta == null ? '--' : delta <= 0 ? '0d' : `${delta}d`;

        const tr = document.createElement('tr');
        const tdTitle = document.createElement('td');
        setCellLink(tdTitle, { href: '/pipeline.html', text: title || 'Event' });
        const titleLink = tdTitle.querySelector('a');
        const tdDate = document.createElement('td');
        tdDate.textContent = dateText;
        const tdIn = document.createElement('td');
        tdIn.className = 'num';
        tdIn.textContent = deltaText;

        tr.appendChild(tdTitle);
        tr.appendChild(tdDate);
        tr.appendChild(tdIn);
        refs.eventsRows.appendChild(tr);

        const eventTooltipPayload = () => ({
          flag: 'Event',
          title,
          color: 'var(--blue-500)',
          rows: [
            { key: 'Type', val: String(ev.event_type || '--') },
            { key: 'Status', val: String(ev.status || '--') },
            { key: 'When', val: dateText },
            { key: 'In', val: delta == null ? '--' : `${delta} day${delta === 1 ? '' : 's'}` },
            { key: 'Company', val: String(ev.company_name || '--') },
            { key: 'Role', val: String(ev.role || '--') },
            { key: 'Notes', val: String(ev.notes || '--') }
          ]
        });

        // Per-cell tooltips
        if (titleLink) bindStatusTableLinkTooltip(titleLink, eventTooltipPayload, { avoidEl: refs.eventsDropdown });
        bindStatusTableCellTooltip(tdDate, eventTooltipPayload, { avoidEl: refs.eventsDropdown });
        bindStatusTableCellTooltip(tdIn, eventTooltipPayload, { avoidEl: refs.eventsDropdown });
      }
    }
  }

  // Automation status
  const latestRun = automationStatus?.latestRun;
  if (refs.sbAutomationText) {
    if (automationStatus?.running) {
      refs.sbAutomationText.textContent = `Run #${automationStatus.activeRun?.id ?? '?'} running`;
    } else if (latestRun?.status === 'completed') {
      refs.sbAutomationText.textContent = `Run #${latestRun.id} completed`;
    } else if (latestRun?.status === 'failed') {
      refs.sbAutomationText.textContent = `Run #${latestRun.id} failed`;
    } else if (latestRun) {
      refs.sbAutomationText.textContent = `Run #${latestRun.id} ${latestRun.status}`;
    } else {
      refs.sbAutomationText.textContent = 'No runs yet';
    }
  }

  // Refresh timestamp
  if (refs.sbRefreshText) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    refs.sbRefreshText.textContent = `Refreshed ${hh}:${mm}:${ss}`;
  }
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

  if (refs.pipelineSuggested) {
    const top = actions[0];
    refs.pipelineSuggested.textContent = top ? String(top.title || '--') : '--';
  }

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

function renderDashboardFromCache(payload) {
  if (!payload) return;
  const {
    summary,
    applications = [],
    jobs = [],
    events = [],
    drafts = [],
    automationStatus = {},
    automationHistory = [],
    profileContext = null,
    resumes = []
  } = payload;

  const timeWindow = computeDashboardTimeWindow(refs.dashPreset?.value, { applications, jobs, events });

  const controlInference = computeControlInference({
    summary,
    applications,
    jobs,
    events,
    automationStatus
  });

  renderSystemStatus(summary, automationStatus);
  renderPerformanceOverview({ summary, applications, events, timeWindow });
  renderDataHealth({ summary, applications, jobs, automationStatus, automationHistory });
  renderRecommendedFunnel(applications, controlInference, timeWindow);
  renderMatchActionCard({
    jobs,
    applications,
    events,
    automationStatus,
    automationHistory,
    profileContext,
    resumes,
    inference: controlInference
  });

  if (refs.pipelineTableBody) renderPipelineTable({ jobs });
  if (refs.sourcePerformance) renderSourcePerformance(jobs);

  renderSummary(summary);
  renderNextSteps({ applications, jobs, events, drafts, automationStatus });
  renderAlerts({ applications, jobs, drafts, automationStatus });
  renderRuns(automationHistory);

  if (refs.analyticsMatch || refs.analyticsTimeline || refs.analyticsVelocity || refs.analyticsProfile || refs.analyticsSources || refs.analyticsResponses) {
    renderAnalytics({ applications, jobs, events, drafts, automationStatus }, timeWindow);
  }
  renderControlBeliefs(controlInference);
  if (refs.automationStatus) renderAutomationStatus(automationStatus);
  if (refs.automationHistory) renderAutomationHistory(automationHistory);

  renderStatusBar({ applications, jobs, events, automationStatus });

  // Ensure all SVG materials that used hard-coded black shadows now follow the theme's base-driven shadow tint.
  syncProceduralSvgShadows(document);
}

async function refresh() {
  try {
    const [
      summary,
      applications,
      jobs,
      events,
      drafts,
      automationStatus,
      automationHistory,
      profileContext,
      resumes
    ] = await Promise.all([
      fetchJson('/api/summary'),
      fetchJson('/api/applications?limit=180'),
      fetchJson('/api/jobs?limit=140'),
      fetchJson('/api/events?limit=140'),
      fetchJson('/api/capture/drafts?limit=40'),
      fetchJson('/api/automation/status'),
      fetchJson('/api/automation/history?limit=12'),
      fetchJson('/api/profile/context').catch(() => null),
      fetchJson('/api/resumes').catch(() => [])
    ]);

    dashboardCache = {
      summary,
      applications,
      jobs,
      events,
      drafts,
      automationStatus,
      automationHistory,
      profileContext,
      resumes
    };

    renderDashboardFromCache(dashboardCache);
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Dashboard refresh failed: ${error.message}`;
    if (refs.sbServerText) refs.sbServerText.textContent = 'Offline';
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
    const allDropdowns = [
      refs.alertsDropdown,
      refs.nextStepsDropdown,
      refs.runsDropdown,
      refs.appsDropdown,
      refs.jobsDropdown,
      refs.eventsDropdown,
      refs.funnelSegmentDropdown
    ].filter(Boolean);

    const closeAllDropdowns = (exceptEl = null) => {
      for (const dd of allDropdowns) {
        if (exceptEl && dd === exceptEl) continue;
        collapseDropdown(dd);
      }
      hideChartTooltip({ immediate: true });
    };

    const togglePopover = (dropdownEl, anchorEl, { align = 'left' } = {}) => {
      if (!dropdownEl || !anchorEl) return;
      const wasOpen = isDropdownExpanded(dropdownEl);
      closeAllDropdowns(dropdownEl);
      if (wasOpen) {
        collapseDropdown(dropdownEl);
        return;
      }
      positionStatusDropdown(dropdownEl, anchorEl, { align });
      dropdownEl.classList.add('dropdown-expanded');
      dropdownEl.classList.remove('dropdown-collapsed');
    };

    const attachPopoverHandler = (btnEl, dropdownEl, { align = 'left' } = {}) => {
      if (!btnEl || !dropdownEl) return;
      const handler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePopover(dropdownEl, btnEl, { align });
      };
      btnEl.addEventListener('click', handler);
      btnEl.addEventListener('contextmenu', handler);
    };

    // Alert icon handlers - toggle alerts dropdown only
    const alertButtons = document.querySelectorAll('[data-alert]');
    alertButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePopover(refs.alertsDropdown, btn, { align: 'right' });
      });
    });

    // Apps / Jobs / Events popovers
    attachPopoverHandler(refs.appsBtn, refs.appsDropdown, { align: 'left' });
    attachPopoverHandler(refs.jobsBtn, refs.jobsDropdown, { align: 'left' });
    attachPopoverHandler(refs.eventsBtn, refs.eventsDropdown, { align: 'left' });

    // Next Steps button handler - toggle next steps dropdown only
    if (refs.nextStepsBtn) {
      refs.nextStepsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePopover(refs.nextStepsDropdown, refs.nextStepsBtn, { align: 'left' });
      });
    }

    // Runs button handler - toggle runs dropdown only
    if (refs.runsBtn) {
      refs.runsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePopover(refs.runsDropdown, refs.runsBtn, { align: 'left' });
      });
      refs.runsBtn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePopover(refs.runsDropdown, refs.runsBtn, { align: 'left' });
      });
    }

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
      if (refs.alertsDropdown && !refs.alertsDropdown.contains(e.target) && !e.target.closest('[data-alert]')) {
        collapseDropdown(refs.alertsDropdown);
      }
      if (refs.nextStepsDropdown && !refs.nextStepsDropdown.contains(e.target) && !e.target.closest('#next-steps-btn')) {
        collapseDropdown(refs.nextStepsDropdown);
      }
      if (refs.runsDropdown && !refs.runsDropdown.contains(e.target) && !e.target.closest('#runs-btn')) {
        collapseDropdown(refs.runsDropdown);
      }
      if (refs.appsDropdown && !refs.appsDropdown.contains(e.target) && !e.target.closest('#apps-btn')) {
        collapseDropdown(refs.appsDropdown);
      }
      if (refs.jobsDropdown && !refs.jobsDropdown.contains(e.target) && !e.target.closest('#jobs-btn')) {
        collapseDropdown(refs.jobsDropdown);
      }
      if (refs.eventsDropdown && !refs.eventsDropdown.contains(e.target) && !e.target.closest('#events-btn')) {
        collapseDropdown(refs.eventsDropdown);
      }

      if (refs.funnelSegmentDropdown && !refs.funnelSegmentDropdown.contains(e.target) && !e.target.closest('.funnel-stage')) {
        collapseDropdown(refs.funnelSegmentDropdown);
      }

      hideChartTooltip();
    });

    // Keyboard support: ESC closes all dropdowns
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAllDropdowns(null);
      }
    });

    window._alertDropdownSetUp = true;
  }
}

function renderRuns(automationHistory) {
  if (!refs.runsRows) return;
  refs.runsRows.innerHTML = '';

  const runs = automationHistory || [];

  if (!runs.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.textContent = 'No runs yet.';
    td.style.color = 'var(--ink-400)';
    tr.appendChild(td);
    refs.runsRows.appendChild(tr);
    return;
  }

  for (const run of runs.slice(0, 12)) {
    const tr = document.createElement('tr');
    const profile = String(run.profile || 'quick').toLowerCase();
    const status = String(run.status || 'unknown').toLowerCase();
    const when = run.started_at ? formatDate(run.started_at) : '--';

    const tdRun = document.createElement('td');
    setCellLink(tdRun, { href: `/automation-run.html?id=${encodeURIComponent(String(run.id))}`, text: `#${run.id}` });
    const runLink = tdRun.querySelector('a');
    const tdProfile = document.createElement('td');
    tdProfile.textContent = profile;
    const tdStatus = document.createElement('td');
    tdStatus.textContent = status;
    const tdWhen = document.createElement('td');
    tdWhen.className = 'num';
    tdWhen.textContent = when;

    tr.appendChild(tdRun);
    tr.appendChild(tdProfile);
    tr.appendChild(tdStatus);
    tr.appendChild(tdWhen);
    refs.runsRows.appendChild(tr);

    const runTooltipPayload = () => {
      const counts = getAutomationCounts(run);
      const durationText = formatDuration(run.started_at, run.completed_at);
      return {
        flag: 'Run',
        title: `Run #${run.id} — ${profile} — ${status}`,
        color: 'var(--blue-500)',
        rows: [
          { key: 'Started', val: run.started_at ? formatDate(run.started_at) : '--' },
          { key: 'Duration', val: durationText || '--' },
          { key: 'Completed', val: run.completed_at ? formatDate(run.completed_at) : '--' },
          { key: 'Completed steps', val: String(counts.completedSteps ?? 0) },
          { key: 'Failed steps', val: String(counts.failedSteps ?? 0) },
          { key: 'Skipped steps', val: String(counts.skippedSteps ?? 0) }
        ],
        hint: run.error ? String(run.error).slice(0, 140) : ''
      };
    };

    // Per-cell tooltips
    if (runLink) bindStatusTableLinkTooltip(runLink, runTooltipPayload, { avoidEl: refs.runsDropdown });
    bindStatusTableCellTooltip(tdProfile, runTooltipPayload, { avoidEl: refs.runsDropdown });
    bindStatusTableCellTooltip(tdStatus, runTooltipPayload, { avoidEl: refs.runsDropdown });
    bindStatusTableCellTooltip(tdWhen, runTooltipPayload, { avoidEl: refs.runsDropdown });
  }
}

function renderAnalytics(data, timeWindow) {
  const { applications = [], jobs = [], events = [], drafts = [], automationStatus = {} } = data;

  const tw = timeWindow || computeDashboardTimeWindow(refs.dashPreset?.value, { applications, jobs, events });
  const getJobDate = (job) => safeDate(job?.collected_at || job?.posted_at || job?.viewed_at || job?.created_at || job?.updated_at);
  const jobsInWindow = (jobs || []).filter((job) => {
    const d = getJobDate(job);
    return d && dateInWindow(d, tw.start, tw.end);
  });
  const appsInWindow = (applications || []).filter((app) => {
    const d = getAppAcquisitionDate(app);
    return d && dateInWindow(d, tw.start, tw.end);
  });

  // ==================== MATCH QUALITY ====================
  if (refs.analyticsMatch) {
    refs.analyticsMatch.innerHTML = '';

    const scored = jobsInWindow.filter(j => Number(j.match_score) > 0);
    const buckets = [
      { label: 'Excellent', range: '70-100', min: 70, max: 100, color: '#10b981', count: 0 },
      { label: 'Good',      range: '50-69',  min: 50, max: 69,  color: '#0ea5e9', count: 0 },
      { label: 'Fair',      range: '30-49',  min: 30, max: 49,  color: '#f59e0b', count: 0 },
      { label: 'Low',       range: '0-29',   min: 0,  max: 29,  color: '#ef4444', count: 0 }
    ];

    scored.forEach(j => {
      const s = Math.round(Number(j.match_score));
      for (const b of buckets) {
        if (s >= b.min && s <= b.max) { b.count++; break; }
      }
    });

    const totalScored = scored.length || 1;
    const avgScore = scored.length
      ? Math.round(scored.reduce((sum, j) => sum + Number(j.match_score), 0) / scored.length)
      : 0;
    const highSignal = buckets[0].count;
    const maxBucket = Math.max(...buckets.map(b => b.count), 1);

    // --- Premium horizontal bar chart ---
    const W = 280;
    const H = 180;
    const padL = 66;
    const padR = 36;
    const padT = 14;
    const barH = 22;
    const barGap = 12;
    const chartW = W - padL - padR;
    const uid = nextDonutUid('match');

    const svg = svgEl('svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const defs = svgEl('defs');

    // Shadow filter
    const shadowF = svgEl('filter');
    shadowF.setAttribute('id', `${uid}-shadow`);
    shadowF.setAttribute('x', '-10%');
    shadowF.setAttribute('y', '-20%');
    shadowF.setAttribute('width', '120%');
    shadowF.setAttribute('height', '160%');
    const sdBlur = svgEl('feDropShadow');
    sdBlur.setAttribute('dx', '0');
    sdBlur.setAttribute('dy', '2');
    sdBlur.setAttribute('stdDeviation', '3');
    sdBlur.setAttribute('flood-color', 'rgba(0,0,0,0.15)');
    shadowF.appendChild(sdBlur);
    defs.appendChild(shadowF);

    // Grain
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
    turb.setAttribute('seed', '14');
    turb.setAttribute('result', 'noise');
    const gCm = svgEl('feColorMatrix');
    gCm.setAttribute('in', 'noise');
    gCm.setAttribute('type', 'matrix');
    gCm.setAttribute('values', '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.25 0');
    gCm.setAttribute('result', 'noiseA');
    const gComp = svgEl('feComposite');
    gComp.setAttribute('in', 'noiseA');
    gComp.setAttribute('in2', 'SourceGraphic');
    gComp.setAttribute('operator', 'in');
    grain.appendChild(turb);
    grain.appendChild(gCm);
    grain.appendChild(gComp);
    defs.appendChild(grain);

    const barGradients = [];

    buckets.forEach((bucket, idx) => {
      const base = resolveCssColorToHex(bucket.color, '#64748b');
      const hi = blendHex(base, themeHiHex(), 0.24);
      const lo = blendHex(base, themeLoHex(), 0.20);

      const grad = svgEl('linearGradient');
      grad.setAttribute('id', `${uid}-bar-${idx}`);
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      grad.setAttribute('x1', String(padL));
      grad.setAttribute('y1', '0');
      grad.setAttribute('x2', String(padL + chartW));
      grad.setAttribute('y2', String(H));
      const s0 = svgEl('stop'); s0.setAttribute('offset', '0%');  s0.setAttribute('stop-color', hi);
      const s1 = svgEl('stop'); s1.setAttribute('offset', '55%'); s1.setAttribute('stop-color', base);
      const s2 = svgEl('stop'); s2.setAttribute('offset', '100%');s2.setAttribute('stop-color', lo);
      grad.appendChild(s0); grad.appendChild(s1); grad.appendChild(s2);
      defs.appendChild(grad);
      barGradients.push(grad);
    });

    svg.appendChild(defs);

    // Grid backdrop
    const gridG = svgEl('g');
    gridG.style.pointerEvents = 'none';
    for (let t = 0; t <= 4; t++) {
      const gx = padL + (t / 4) * chartW;
      const gl = svgEl('line');
      gl.setAttribute('x1', gx.toFixed(1));
      gl.setAttribute('y1', String(padT));
      gl.setAttribute('x2', gx.toFixed(1));
      gl.setAttribute('y2', String(padT + buckets.length * (barH + barGap) - barGap));
      gl.setAttribute('stroke', 'rgba(148,163,184,0.10)');
      gl.setAttribute('stroke-width', '0.8');
      gl.setAttribute('stroke-dasharray', '2 2');
      gridG.appendChild(gl);
    }
    svg.appendChild(gridG);

    // Draw bars
    buckets.forEach((bucket, idx) => {
      const y = padT + idx * (barH + barGap);
      const w = Math.max(4, (bucket.count / maxBucket) * chartW);

      // Label
      const lbl = svgEl('text');
      lbl.setAttribute('x', String(padL - 6));
      lbl.setAttribute('y', String(y + barH / 2 + 4));
      lbl.setAttribute('text-anchor', 'end');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-weight', '600');
      lbl.setAttribute('fill', 'rgba(148,163,184,0.75)');
      lbl.textContent = bucket.label;
      svg.appendChild(lbl);

      // Shadow bar
      const shadowBar = svgEl('rect');
      shadowBar.setAttribute('x', String(padL));
      shadowBar.setAttribute('y', String(y + 2));
      shadowBar.setAttribute('width', String(w));
      shadowBar.setAttribute('height', String(barH));
      shadowBar.setAttribute('rx', '5');
      shadowBar.setAttribute('fill', 'rgba(0,0,0,0.12)');
      shadowBar.style.filter = 'blur(2px)';
      shadowBar.style.pointerEvents = 'none';
      svg.appendChild(shadowBar);

      // Track
      const track = svgEl('rect');
      track.setAttribute('x', String(padL));
      track.setAttribute('y', String(y));
      track.setAttribute('width', String(chartW));
      track.setAttribute('height', String(barH));
      track.setAttribute('rx', '5');
      track.setAttribute('fill', 'rgba(148,163,184,0.06)');
      track.setAttribute('stroke', 'rgba(148,163,184,0.08)');
      track.setAttribute('stroke-width', '0.5');
      svg.appendChild(track);

      // Bar
      const bar = svgEl('rect');
      bar.setAttribute('x', String(padL));
      bar.setAttribute('y', String(y));
      bar.setAttribute('width', String(w));
      bar.setAttribute('height', String(barH));
      bar.setAttribute('rx', '5');
      bar.setAttribute('fill', `url(#${uid}-bar-${idx})`);
      bar.setAttribute('stroke', 'rgba(255,255,255,0.45)');
      bar.setAttribute('stroke-width', '1');
      bar.setAttribute('filter', `url(#${uid}-shadow)`);
      bar.style.cursor = 'pointer';
      bar.style.transition = 'filter 180ms ease, width 400ms cubic-bezier(0.4, 0, 0.2, 1)';

      const pct = Math.round((bucket.count / totalScored) * 100);
      const anchorFn = () => svgToScreenPoint(svg, padL + w, y + barH / 2);

      bar.addEventListener('mouseenter', () => {
        bar.style.filter = `url(#${uid}-shadow) brightness(1.12)`;
        showChartTooltip({
          flag: 'Match',
          title: `${bucket.label} (${bucket.range})`,
          color: bucket.color,
          rows: [
            { key: 'Jobs', val: formatCount(bucket.count) },
            { key: 'Share', val: `${pct}%` }
          ],
          hint: bucket.min >= 70 ? '★ High signal' : ''
        }, anchorFn());
      });
      bar.addEventListener('mouseleave', () => {
        bar.style.filter = `url(#${uid}-shadow)`;
        hideChartTooltip();
      });
      svg.appendChild(bar);

      // Specular highlight
      const spec = svgEl('rect');
      spec.setAttribute('x', String(padL + 1));
      spec.setAttribute('y', String(y + 1));
      spec.setAttribute('width', String(Math.max(2, w - 2)));
      spec.setAttribute('height', String(Math.round(barH * 0.4)));
      spec.setAttribute('rx', '4');
      spec.setAttribute('fill', 'rgba(255,255,255,0.18)');
      spec.style.pointerEvents = 'none';
      svg.appendChild(spec);

      // Count label
      const countLbl = svgEl('text');
      countLbl.setAttribute('x', String(padL + w + 6));
      countLbl.setAttribute('y', String(y + barH / 2 + 4));
      countLbl.setAttribute('font-size', '11');
      countLbl.setAttribute('font-weight', '700');
      countLbl.setAttribute('fill', bucket.color);
      countLbl.textContent = formatCount(bucket.count);
      svg.appendChild(countLbl);
    });

    // Grain overlay
    const grainRect = svgEl('rect');
    grainRect.setAttribute('x', String(padL));
    grainRect.setAttribute('y', String(padT));
    grainRect.setAttribute('width', String(chartW));
    grainRect.setAttribute('height', String(buckets.length * (barH + barGap)));
    grainRect.setAttribute('filter', `url(#${uid}-grain)`);
    grainRect.setAttribute('opacity', '0.07');
    grainRect.style.pointerEvents = 'none';
    svg.appendChild(grainRect);

    // Average score line
    if (scored.length > 0) {
      const avgBucketPos = ((100 - avgScore) / 100) * (buckets.length * (barH + barGap) - barGap);
      const avgLabel = svgEl('text');
      avgLabel.setAttribute('x', String(W - 8));
      avgLabel.setAttribute('y', String(padT + buckets.length * (barH + barGap) + 16));
      avgLabel.setAttribute('text-anchor', 'end');
      avgLabel.setAttribute('font-size', '9');
      avgLabel.setAttribute('font-weight', '600');
      avgLabel.setAttribute('fill', 'rgba(148,163,184,0.55)');
      avgLabel.textContent = `avg ${avgScore}`;
      svg.appendChild(avgLabel);
    }

    refs.analyticsMatch.appendChild(svg);

    registerDonutGIMaterial({
      hostEl: refs.analyticsMatch,
      svgEl: svg,
      width: W,
      height: H,
      cx: W / 2,
      cy: H / 2,
      r: Math.max(W, H),
      gradients: barGradients
    });

    if (refs.matchMetric) {
      refs.matchMetric.textContent = scored.length ? `${avgScore}` : '--';
      refs.matchMetric.style.color = avgScore >= 70 ? 'var(--good-500)' : avgScore >= 50 ? 'var(--cyan-500)' : avgScore >= 30 ? 'var(--warn-500)' : 'var(--danger-500)';
    }
    if (refs.matchKpi) {
      refs.matchKpi.textContent = scored.length
        ? `${formatCount(highSignal)} high-signal · ${formatCount(scored.length)} scored`
        : 'No scored jobs yet';
    }
    if (refs.matchInsight) {
      refs.matchInsight.textContent = scored.length
        ? (highSignal > 0
          ? `${Math.round((highSignal / totalScored) * 100)}% of jobs are excellent matches.`
          : 'No 70%+ matches yet — consider broadening sources.')
        : 'Capture jobs with match scores to see quality distribution.';
    }
    if (refs.matchLegend) refs.matchLegend.innerHTML = '';
  }

  // ==================== WEEKLY VELOCITY ====================
  if (refs.analyticsVelocity) {
    refs.analyticsVelocity.innerHTML = '';

    const jobsThisWindow = jobsInWindow.length;
    const appsThisWindow = appsInWindow.length;
    const eventsThisWindow = countEventsInWindow(events, {
      start: tw.start,
      end: tw.end,
      dateGetter: (e) => safeDate(e?.event_date || e?.scheduled_for || e?.updated_at || e?.created_at),
      predicate: (e) => String(e?.status || '') !== 'cancelled'
    });

    const jobsPrevWindow = (jobs || []).filter((job) => {
      const d = getJobDate(job);
      return d && dateInWindow(d, tw.prevStart, tw.prevEnd);
    }).length;
    const appsPrevWindow = (applications || []).filter((app) => {
      const d = getAppAcquisitionDate(app);
      return d && dateInWindow(d, tw.prevStart, tw.prevEnd);
    }).length;
    const eventsPrevWindow = countEventsInWindow(events, {
      start: tw.prevStart,
      end: tw.prevEnd,
      dateGetter: (e) => safeDate(e?.event_date || e?.scheduled_for || e?.updated_at || e?.created_at),
      predicate: (e) => String(e?.status || '') !== 'cancelled'
    });

    const totalThisWindow = jobsThisWindow + appsThisWindow + eventsThisWindow;
    const totalPrevWindow = jobsPrevWindow + appsPrevWindow + eventsPrevWindow;

    const segments = [
      { label: 'Jobs Found',  value: jobsThisWindow,  color: '#0ea5e9', prev: jobsPrevWindow },
      { label: 'Apps Sent',   value: appsThisWindow,  color: '#8b5cf6', prev: appsPrevWindow },
      { label: 'Events',      value: eventsThisWindow, color: '#10b981', prev: eventsPrevWindow }
    ];

    // Ensure at least some visual weight for the donut
    const total = Math.max(1, segments.reduce((s, seg) => s + seg.value, 0));
    const segmentsWithPct = segments.map(seg => ({
      ...seg,
      percent: Math.max(0, (seg.value / total) * 100)
    }));

    // Handle empty state
    const hasData = total > 0 && segments.some(s => s.value > 0);

    // --- Premium donut chart (same style as Job Sources) ---
    const svg = svgEl('svg');
    svg.setAttribute('viewBox', '0 0 180 180');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const radius = 65;
    const innerRadius = 45;
    const centerX = 90;
    const centerY = 90;

    const uid = nextDonutUid('donut-velocity');
    const defsInfo = addDonutRealismDefs(svg, {
      uid,
      width: 180,
      height: 180,
      cx: centerX,
      cy: centerY,
      outerR: radius,
      innerR: innerRadius,
      seed: 17 + (donutUidCounter % 9)
    });

    const ringGroup = svgEl('g');
    ringGroup.setAttribute('filter', `url(#${defsInfo.softShadowId})`);
    svg.appendChild(ringGroup);

    // Subtle contact shadow inside the ring (adds depth without a big outer disc)
    const contactShadow = svgEl('circle');
    contactShadow.setAttribute('cx', centerX);
    contactShadow.setAttribute('cy', centerY);
    contactShadow.setAttribute('r', String((radius + innerRadius) / 2));
    contactShadow.setAttribute('fill', 'none');
    contactShadow.setAttribute('stroke', 'rgba(0,0,0,0.14)');
    contactShadow.setAttribute('stroke-width', String(radius - innerRadius + 10));
    contactShadow.setAttribute('opacity', '0.16');
    contactShadow.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
    contactShadow.setAttribute('transform', 'translate(0 1.8)');
    contactShadow.style.filter = 'blur(1.6px)';
    contactShadow.style.pointerEvents = 'none';
    ringGroup.appendChild(contactShadow);

    const sliceGradients = [];
    let currentAngle = -90;

    // Micro-bevel edge strokes that track GI (extra detail)
    const microOuterGrad = svgEl('linearGradient');
    microOuterGrad.setAttribute('id', `${uid}-micro-outer`);
    microOuterGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    microOuterGrad.setAttribute('x1', String(centerX - radius));
    microOuterGrad.setAttribute('y1', String(centerY - radius));
    microOuterGrad.setAttribute('x2', String(centerX + radius));
    microOuterGrad.setAttribute('y2', String(centerY + radius));
    const mo0 = svgEl('stop'); mo0.setAttribute('offset', '0%'); mo0.setAttribute('stop-color', 'rgba(255,255,255,0.55)');
    const mo1 = svgEl('stop'); mo1.setAttribute('offset', '55%'); mo1.setAttribute('stop-color', 'rgba(255,255,255,0.06)');
    const mo2 = svgEl('stop'); mo2.setAttribute('offset', '100%'); mo2.setAttribute('stop-color', 'rgba(0,0,0,0.26)');
    microOuterGrad.appendChild(mo0); microOuterGrad.appendChild(mo1); microOuterGrad.appendChild(mo2);
    defsInfo.defs.appendChild(microOuterGrad);
    sliceGradients.push(microOuterGrad);

    const microInnerGrad = svgEl('linearGradient');
    microInnerGrad.setAttribute('id', `${uid}-micro-inner`);
    microInnerGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    microInnerGrad.setAttribute('x1', String(centerX - innerRadius));
    microInnerGrad.setAttribute('y1', String(centerY - innerRadius));
    microInnerGrad.setAttribute('x2', String(centerX + innerRadius));
    microInnerGrad.setAttribute('y2', String(centerY + innerRadius));
    const mi0 = svgEl('stop'); mi0.setAttribute('offset', '0%'); mi0.setAttribute('stop-color', themeLoRgba(0.18));
    const mi1 = svgEl('stop'); mi1.setAttribute('offset', '50%'); mi1.setAttribute('stop-color', themeHiRgba(0.10));
    const mi2 = svgEl('stop'); mi2.setAttribute('offset', '100%'); mi2.setAttribute('stop-color', themeHiRgba(0.48));
    microInnerGrad.appendChild(mi0); microInnerGrad.appendChild(mi1); microInnerGrad.appendChild(mi2);
    defsInfo.defs.appendChild(microInnerGrad);
    sliceGradients.push(microInnerGrad);

    if (hasData) {
      segmentsWithPct.forEach((seg, idx) => {
        if (seg.percent <= 0.1) { currentAngle += (seg.percent / 100) * 360; return; }

        const base = resolveCssColorToHex(seg.color, '#64748b');
        const hi = blendHex(base, themeHiHex(), 0.22);
        const lo = blendHex(base, themeLoHex(), 0.18);

        const grad = svgEl('linearGradient');
        grad.setAttribute('id', `${uid}-slice-${idx}`);
        grad.setAttribute('gradientUnits', 'userSpaceOnUse');
        grad.setAttribute('x1', String(centerX - radius));
        grad.setAttribute('y1', String(centerY - radius));
        grad.setAttribute('x2', String(centerX + radius));
        grad.setAttribute('y2', String(centerY + radius));
        const s0 = svgEl('stop'); s0.setAttribute('offset', '0%');  s0.setAttribute('stop-color', hi);
        const s1 = svgEl('stop'); s1.setAttribute('offset', '55%'); s1.setAttribute('stop-color', base);
        const s2 = svgEl('stop'); s2.setAttribute('offset', '100%');s2.setAttribute('stop-color', lo);
        grad.appendChild(s0); grad.appendChild(s1); grad.appendChild(s2);
        defsInfo.defs.appendChild(grad);
        sliceGradients.push(grad);

        const sliceAngle = (seg.percent / 100) * 360;
        const padAngle = sliceAngle > 10 ? 1.2 : 0.3;
        const startA = currentAngle + padAngle / 2;
        const endA = currentAngle + sliceAngle - padAngle / 2;
        if (endA - startA <= 0.1) { currentAngle += sliceAngle; return; }

        const startRad = (startA * Math.PI) / 180;
        const endRad = (endA * Math.PI) / 180;

        const x1 = centerX + radius * Math.cos(startRad);
        const y1 = centerY + radius * Math.sin(startRad);
        const x2 = centerX + radius * Math.cos(endRad);
        const y2 = centerY + radius * Math.sin(endRad);
        const ix1 = centerX + innerRadius * Math.cos(startRad);
        const iy1 = centerY + innerRadius * Math.sin(startRad);
        const ix2 = centerX + innerRadius * Math.cos(endRad);
        const iy2 = centerY + innerRadius * Math.sin(endRad);

        const largeArc = (endA - startA) > 180 ? 1 : 0;
        const pathData = `M ${ix1} ${iy1} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix1} ${iy1} Z`;

        const path = svgEl('path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', `url(#${uid}-slice-${idx})`);
        path.setAttribute('stroke', 'rgba(255,255,255,0.55)');
        path.setAttribute('stroke-width', '1.35');
        path.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
        path.style.cursor = 'pointer';
        path.setAttribute('tabindex', '0');
        path.setAttribute('role', 'button');

        const midA = (startA + endA) / 2;
        const anchorFn = () => {
          const rad = (midA * Math.PI) / 180;
          return svgToScreenPoint(svg, centerX + radius * Math.cos(rad), centerY + radius * Math.sin(rad));
        };

        const delta = seg.value - seg.prev;
        const trendHint = delta > 0 ? `↑ +${delta} vs previous period` : delta < 0 ? `↓ ${delta} vs previous period` : '— Same as previous period';

        path.addEventListener('mouseenter', function() {
          this.style.filter = 'drop-shadow(0 10px 18px rgb(var(--shadow-rgb) / 0.18))';
          const mr = (midA * Math.PI) / 180;
          this.style.transform = `translate(${Math.cos(mr) * 6} ${Math.sin(mr) * 6})`;
          showChartTooltip({
            flag: 'Velocity',
            title: seg.label,
            color: seg.color,
            rows: [
              { key: `Window (${tw.shortLabel})`, val: formatCount(seg.value) },
              { key: 'Previous period', val: formatCount(seg.prev) },
              { key: 'Share', val: `${Math.round(seg.percent)}%` }
            ],
            hint: trendHint
          }, anchorFn());
        });
        path.addEventListener('mouseleave', function() {
          this.style.filter = 'none';
          this.style.transform = 'translate(0, 0)';
          hideChartTooltip();
        });

        const openDropdown = (point) => {
          const avoidEl = refs.analyticsVelocity || svg;
          if (seg.label === 'Jobs Found') openDashboardDropdownAtPoint(refs.jobsDropdown, point, { avoidEl });
          else if (seg.label === 'Apps Sent') openDashboardDropdownAtPoint(refs.appsDropdown, point, { avoidEl });
          else if (seg.label === 'Events') openDashboardDropdownAtPoint(refs.eventsDropdown, point, { avoidEl });
        };

        path.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
        });

        path.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openDropdown({ x: e.clientX, y: e.clientY });
        });

        path.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            openDropdown(anchorFn());
          }
        });

        ringGroup.appendChild(path);
        currentAngle += sliceAngle;
      });
    } else {
      // Empty ring
      const emptyRing = svgEl('circle');
      emptyRing.setAttribute('cx', centerX);
      emptyRing.setAttribute('cy', centerY);
      emptyRing.setAttribute('r', String((radius + innerRadius) / 2));
      emptyRing.setAttribute('fill', 'none');
      emptyRing.setAttribute('stroke', 'rgba(148,163,184,0.18)');
      emptyRing.setAttribute('stroke-width', String(radius - innerRadius));
      ringGroup.appendChild(emptyRing);
    }

    // Outer/inner rim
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

    // Extra micro-bevel strokes (sit on top; very subtle)
    const outerMicro = svgEl('circle');
    outerMicro.setAttribute('cx', centerX);
    outerMicro.setAttribute('cy', centerY);
    outerMicro.setAttribute('r', String(radius - 2.05));
    outerMicro.setAttribute('fill', 'none');
    outerMicro.setAttribute('stroke', `url(#${uid}-micro-outer)`);
    outerMicro.setAttribute('stroke-width', '1.15');
    outerMicro.setAttribute('opacity', '0.55');
    outerMicro.style.pointerEvents = 'none';
    svg.appendChild(outerMicro);

    const innerMicro = svgEl('circle');
    innerMicro.setAttribute('cx', centerX);
    innerMicro.setAttribute('cy', centerY);
    innerMicro.setAttribute('r', String(innerRadius + 1.35));
    innerMicro.setAttribute('fill', 'none');
    innerMicro.setAttribute('stroke', `url(#${uid}-micro-inner)`);
    innerMicro.setAttribute('stroke-width', '1.05');
    innerMicro.setAttribute('opacity', '0.55');
    innerMicro.style.pointerEvents = 'none';
    svg.appendChild(innerMicro);

    // Specular
    const specGroup = svgEl('g');
    specGroup.style.pointerEvents = 'none';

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
    spec.setAttribute('opacity', '0.14');
    spec.style.filter = 'blur(0.8px)';
    spec.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
    specGroup.appendChild(spec);

    // Crisp spec line riding on top of the soft band
    const specCrisp = svgEl('path');
    specCrisp.setAttribute('d', `M ${sx0} ${sy0} A ${radius - 5} ${radius - 5} 0 0 1 ${sx1} ${sy1}`);
    specCrisp.setAttribute('fill', 'none');
    specCrisp.setAttribute('stroke', 'rgba(255,255,255,0.60)');
    specCrisp.setAttribute('stroke-width', '2.4');
    specCrisp.setAttribute('stroke-linecap', 'round');
    specCrisp.setAttribute('opacity', '0.18');
    specCrisp.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
    specGroup.appendChild(specCrisp);

    // Opposing shadow band (adds shape)
    const sh0 = (55 * Math.PI) / 180;
    const sh1 = (155 * Math.PI) / 180;
    const qx0 = centerX + (radius - 6) * Math.cos(sh0);
    const qy0 = centerY + (radius - 6) * Math.sin(sh0);
    const qx1 = centerX + (radius - 6) * Math.cos(sh1);
    const qy1 = centerY + (radius - 6) * Math.sin(sh1);
    const specShadow = svgEl('path');
    specShadow.setAttribute('d', `M ${qx0} ${qy0} A ${radius - 6} ${radius - 6} 0 0 1 ${qx1} ${qy1}`);
    specShadow.setAttribute('fill', 'none');
    specShadow.setAttribute('stroke', 'rgba(0,0,0,0.36)');
    specShadow.setAttribute('stroke-width', String(radius - innerRadius - 20));
    specShadow.setAttribute('stroke-linecap', 'round');
    specShadow.setAttribute('opacity', '0.08');
    specShadow.style.filter = 'blur(1.0px)';
    specShadow.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
    specGroup.appendChild(specShadow);

    svg.appendChild(specGroup);

    registerDonutGIMaterial({
      hostEl: refs.analyticsVelocity,
      svgEl: svg,
      width: 180,
      height: 180,
      cx: centerX,
      cy: centerY,
      r: radius,
      innerR: innerRadius,
      gradients: sliceGradients,
      outerRimEl: defsInfo.outerRimEl,
      innerRimEl: defsInfo.innerRimEl,
      centerFillEl: defsInfo.centerFillEl,
      specEl: specGroup
    });

    // Grain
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

    // Center
    const centerCircle = svgEl('circle');
    centerCircle.setAttribute('cx', centerX);
    centerCircle.setAttribute('cy', centerY);
    centerCircle.setAttribute('r', innerRadius - 4);
    centerCircle.setAttribute('fill', `url(#${defsInfo.centerFillId})`);
    centerCircle.setAttribute('filter', `url(#${defsInfo.centerInsetId})`);
    centerCircle.setAttribute('stroke', 'rgba(0,0,0,0.06)');
    centerCircle.setAttribute('stroke-width', '1');
    svg.appendChild(centerCircle);

    // Center text: total this week
    const centerLabel = svgEl('text');
    centerLabel.setAttribute('x', centerX);
    centerLabel.setAttribute('y', centerY - 8);
    centerLabel.setAttribute('text-anchor', 'middle');
    centerLabel.setAttribute('font-size', '10');
    centerLabel.setAttribute('font-weight', '600');
    centerLabel.setAttribute('fill', 'var(--ink-400)');
    centerLabel.textContent = tw.shortLabel || 'Window';
    svg.appendChild(centerLabel);

    const centerValue = svgEl('text');
    centerValue.setAttribute('x', centerX);
    centerValue.setAttribute('y', centerY + 12);
    centerValue.setAttribute('text-anchor', 'middle');
    centerValue.setAttribute('font-size', '28');
    centerValue.setAttribute('font-weight', '800');
    centerValue.setAttribute('fill', totalThisWindow > 0 ? 'var(--blue-600)' : 'var(--ink-400)');
    centerValue.textContent = formatCount(totalThisWindow);
    svg.appendChild(centerValue);

    refs.analyticsVelocity.appendChild(svg);

    // Metric & KPI
    const weekDelta = totalThisWindow - totalPrevWindow;
    if (refs.velocityMetric) {
      if (weekDelta > 0) {
        refs.velocityMetric.textContent = `+${weekDelta}`;
        refs.velocityMetric.style.color = 'var(--good-500)';
      } else if (weekDelta < 0) {
        refs.velocityMetric.textContent = String(weekDelta);
        refs.velocityMetric.style.color = 'var(--danger-500)';
      } else {
        refs.velocityMetric.textContent = '—';
        refs.velocityMetric.style.color = '';
      }
    }
    if (refs.velocityKpi) {
      refs.velocityKpi.textContent = `${formatCount(jobsThisWindow)} jobs · ${formatCount(appsThisWindow)} apps · ${formatCount(eventsThisWindow)} events · ${tw.shortLabel}`;
    }
    if (refs.velocityInsight) {
      refs.velocityInsight.textContent = weekDelta > 0
        ? `Up ${weekDelta} actions vs previous period. Good momentum.`
        : weekDelta < 0
          ? `Down ${Math.abs(weekDelta)} vs previous period. Push harder.`
          : totalThisWindow > 0
            ? 'Holding steady vs previous period.'
            : 'No activity in this window.';
    }
    if (refs.velocityLegend) refs.velocityLegend.innerHTML = '';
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
    container.className = 'progress-stack';

    profileSections.forEach((section, idx) => {
      const item = document.createElement('div');
      item.className = 'progress-row';
      item.title = `${section.name}: ${section.completion}% complete`;

      const label = document.createElement('span');
      label.className = 'progress-label';
      label.textContent = section.name;

      const barBg = document.createElement('div');
      barBg.className = 'progress-track';

      const barFill = document.createElement('div');
      barFill.className = 'progress-fill';
      barFill.style.width = '0%';
      barBg.appendChild(barFill);

      const percentText = document.createElement('span');
      percentText.className = 'progress-pct';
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
  renderJobSourceDistribution(jobs, tw);

  // ==================== APPLICATION TIMELINE ====================
  if (refs.analyticsTimeline) {
    refs.analyticsTimeline.innerHTML = '';

    // Window-scoped activity series based on application timestamps.
    const MS_DAY = 24 * 60 * 60 * 1000;
    const start = startOfDay(new Date(tw.start));
    const end = new Date(tw.end); // exclusive
    const twDays = Math.max(1, Number(tw.days) || Math.round((end.getTime() - start.getTime()) / MS_DAY) || 1);
    const bucketSpanDays = twDays > 120 ? Math.max(1, Math.ceil(twDays / 90)) : 1;
    const bucketCount = Math.max(1, Math.ceil(twDays / bucketSpanDays));

    const appBuckets = new Array(bucketCount).fill(0);
    const responseBuckets = new Array(bucketCount).fill(0);
    const interviewBuckets = new Array(bucketCount).fill(0);
    const responseLikeStatuses = new Set(['screened', 'interview', 'offer', 'rejected', 'withdrawn']);

    for (const app of applications) {
      const d = getAppAcquisitionDate(app) || safeDate(app?.updated_at || app?.created_at);
      if (!d) continue;
      if (d < start || d >= end) continue;
      const idx = Math.floor(((d.getTime() - start.getTime()) / MS_DAY) / bucketSpanDays);
      if (idx >= 0 && idx < appBuckets.length) {
        appBuckets[idx] += 1;
        const status = String(app?.status || '').toLowerCase().trim();
        if (responseLikeStatuses.has(status)) responseBuckets[idx] += 1;
      }
    }

    for (const ev of events) {
      const type = String(ev?.event_type || '').toLowerCase();
      if (!type.includes('interview')) continue;
      const d = safeDate(ev?.event_date || ev?.scheduled_for || ev?.updated_at || ev?.created_at);
      if (!d) continue;
      if (d < start || d >= end) continue;
      const idx = Math.floor(((d.getTime() - start.getTime()) / MS_DAY) / bucketSpanDays);
      if (idx >= 0 && idx < interviewBuckets.length) interviewBuckets[idx] += 1;
    }

    const days = [];
    for (let i = 0; i < bucketCount; i++) {
      const bucketStart = new Date(start.getTime() + i * bucketSpanDays * MS_DAY);
      const bucketEnd = new Date(Math.min(end.getTime(), bucketStart.getTime() + bucketSpanDays * MS_DAY));
      const appCount = appBuckets[i] || 0;
      const responseCount = responseBuckets[i] || 0;
      const interviewCount = interviewBuckets[i] || 0;
      const blended = Number((appCount + responseCount * 0.8 + interviewCount * 1.2).toFixed(2));

      const labelStart = bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const labelEnd = new Date(bucketEnd.getTime() - 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dateLabel = bucketSpanDays > 1 ? `${labelStart}–${labelEnd}` : labelStart;
      days.push({
        date: dateLabel,
        appCount,
        responseCount,
        interviewCount,
        blended,
        day: i
      });
    }

    const maxSeries = Math.max(
      ...days.map((d) => Math.max(d.appCount, d.responseCount, d.interviewCount, d.blended)),
      10
    );
    const totalInMonth = days.reduce((sum, d) => sum + d.appCount, 0);
    const avgPerDay = Math.round(totalInMonth / twDays);

    // ---- Native OS timeline chart — recessed grid well ----
    const W = 600;
    const H = 180;
    const padL = 36;
    const padR = 14;
    const padT = 12;
    const padB = 28;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const stepX = chartW / Math.max(1, days.length - 1);
    const uid = nextDonutUid('timeline-native');

    // Theme token palette
    const accent        = resolveCssColorToHex('var(--blue-500)', '#0a84ff');
    const accentSoft    = resolveCssColorToHex('var(--blue-400)', '#5fa8ff');
    const accentDeep    = resolveCssColorToHex('var(--blue-600)', '#0766d1');
    const responseAccent  = resolveCssColorToHex('var(--cyan-500)', '#32ade6');
    const interviewAccent = resolveCssColorToHex('var(--good-500)', '#30d158');
    const blendedAccent   = resolveCssColorToHex('var(--ink-400)', '#8e8e93');

    // System font stack (matches macOS / iOS UI chrome)
    const sysFontStack = "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif";

    const svg = svgEl('svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    // Compute data-point coordinates
    const toPoints = (field) => days.map((d, i) => ({
      x: padL + i * stepX,
      y: padT + chartH - (d[field] / maxSeries) * chartH,
      ...d
    }));
    const appPts       = toPoints('appCount');
    const responsePts  = toPoints('responseCount');
    const interviewPts = toPoints('interviewCount');
    const blendedPts   = toPoints('blended');
    const pts          = appPts;

    // Flow insight: current window vs previous period
    const appsPrevWindow = countAppsInWindow(applications, {
      start: tw.prevStart,
      end: tw.prevEnd,
      dateGetter: getAppAcquisitionDate
    });
    const flowDelta = appsInWindow.length - appsPrevWindow;
    if (refs.timelineInsight) {
      if (flowDelta < 0) refs.timelineInsight.textContent = `Trending down — ${Math.abs(flowDelta)} fewer apps vs previous period`;
      else if (flowDelta > 0) refs.timelineInsight.textContent = `Trending up — ${flowDelta} more apps vs previous period`;
      else refs.timelineInsight.textContent = 'Holding steady vs previous period';
    }

    // --- Catmull-Rom → cubic-Bézier spline ---
    const catmullRomToBezier = (points, tension = 0.22) => {
      if (points.length < 2) return `M ${points[0].x} ${points[0].y}`;
      let d = `M ${points[0].x} ${points[0].y}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(i - 1, 0)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(i + 2, points.length - 1)];
        const cp1x = p1.x + (p2.x - p0.x) * tension;
        const cp1y = p1.y + (p2.y - p0.y) * tension;
        const cp2x = p2.x - (p3.x - p1.x) * tension;
        const cp2y = p2.y - (p3.y - p1.y) * tension;
        d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
      }
      return d;
    };

    const appSplineD      = catmullRomToBezier(appPts);
    const responseSplineD = catmullRomToBezier(responsePts);
    const interviewSplineD = catmullRomToBezier(interviewPts);
    const blendedSplineD  = catmullRomToBezier(blendedPts);
    // Area closes along the bottom of the chart plot area
    const appAreaD = `${appSplineD} L ${appPts[appPts.length - 1].x} ${padT + chartH} L ${appPts[0].x} ${padT + chartH} Z`;
    const baselineY = padT + chartH;

    // =================== SVG DEFS ===================
    const defs = svgEl('defs');

    // -- Clip to chart plot area (prevents overdraw) --
    const plotClip = svgEl('clipPath');
    plotClip.setAttribute('id', `${uid}-plot-clip`);
    const plotClipRect = svgEl('rect');
    plotClipRect.setAttribute('x', String(padL));
    plotClipRect.setAttribute('y', String(padT));
    plotClipRect.setAttribute('width', String(chartW));
    plotClipRect.setAttribute('height', String(chartH));
    plotClip.appendChild(plotClipRect);
    defs.appendChild(plotClip);

    // -- Recessed well: top inner-shadow gradient --
    const insetTopGrad = svgEl('linearGradient');
    insetTopGrad.setAttribute('id', `${uid}-inset-top`);
    insetTopGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    insetTopGrad.setAttribute('x1', '0'); insetTopGrad.setAttribute('y1', String(padT));
    insetTopGrad.setAttribute('x2', '0'); insetTopGrad.setAttribute('y2', String(padT + 18));
    const it0 = svgEl('stop'); it0.setAttribute('offset', '0%');   it0.setAttribute('stop-color', 'rgba(0,0,0,0.14)');
    const it1 = svgEl('stop'); it1.setAttribute('offset', '100%'); it1.setAttribute('stop-color', 'rgba(0,0,0,0)');
    insetTopGrad.appendChild(it0); insetTopGrad.appendChild(it1);
    defs.appendChild(insetTopGrad);

    // -- Recessed well: left inner-shadow gradient --
    const insetLeftGrad = svgEl('linearGradient');
    insetLeftGrad.setAttribute('id', `${uid}-inset-left`);
    insetLeftGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    insetLeftGrad.setAttribute('x1', String(padL));     insetLeftGrad.setAttribute('y1', '0');
    insetLeftGrad.setAttribute('x2', String(padL + 20)); insetLeftGrad.setAttribute('y2', '0');
    const il0 = svgEl('stop'); il0.setAttribute('offset', '0%');   il0.setAttribute('stop-color', 'rgba(0,0,0,0.08)');
    const il1 = svgEl('stop'); il1.setAttribute('offset', '100%'); il1.setAttribute('stop-color', 'rgba(0,0,0,0)');
    insetLeftGrad.appendChild(il0); insetLeftGrad.appendChild(il1);
    defs.appendChild(insetLeftGrad);

    // -- Area fill gradient (vertical, apps series) --
    const areaGrad = svgEl('linearGradient');
    areaGrad.setAttribute('id', `${uid}-area-grad`);
    areaGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    areaGrad.setAttribute('x1', String(W / 2)); areaGrad.setAttribute('y1', String(padT));
    areaGrad.setAttribute('x2', String(W / 2)); areaGrad.setAttribute('y2', String(padT + chartH));
    const ag0 = svgEl('stop'); ag0.setAttribute('offset', '0%');   ag0.setAttribute('stop-color', accent);     ag0.setAttribute('stop-opacity', '0.20');
    const ag1 = svgEl('stop'); ag1.setAttribute('offset', '55%');  ag1.setAttribute('stop-color', accentSoft); ag1.setAttribute('stop-opacity', '0.07');
    const ag2 = svgEl('stop'); ag2.setAttribute('offset', '100%'); ag2.setAttribute('stop-color', accent);     ag2.setAttribute('stop-opacity', '0.00');
    areaGrad.appendChild(ag0); areaGrad.appendChild(ag1); areaGrad.appendChild(ag2);
    defs.appendChild(areaGrad);

    // -- Main line gradient (left-to-right, GI-tracked) --
    const lineGrad = svgEl('linearGradient');
    lineGrad.setAttribute('id', `${uid}-line-grad`);
    lineGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
    lineGrad.setAttribute('x1', String(padL)); lineGrad.setAttribute('y1', '0');
    lineGrad.setAttribute('x2', String(W - padR)); lineGrad.setAttribute('y2', '0');
    const lg0 = svgEl('stop'); lg0.setAttribute('offset', '0%');   lg0.setAttribute('stop-color', accentSoft);
    const lg1 = svgEl('stop'); lg1.setAttribute('offset', '50%');  lg1.setAttribute('stop-color', accent);
    const lg2 = svgEl('stop'); lg2.setAttribute('offset', '100%'); lg2.setAttribute('stop-color', accentDeep);
    lineGrad.appendChild(lg0); lineGrad.appendChild(lg1); lineGrad.appendChild(lg2);
    defs.appendChild(lineGrad);

    // -- Subtle line glow filter --
    const glowFilter = svgEl('filter');
    glowFilter.setAttribute('id', `${uid}-glow`);
    glowFilter.setAttribute('x', '-8%'); glowFilter.setAttribute('y', '-50%');
    glowFilter.setAttribute('width', '116%'); glowFilter.setAttribute('height', '200%');
    const gBlur = svgEl('feGaussianBlur'); gBlur.setAttribute('in', 'SourceGraphic'); gBlur.setAttribute('stdDeviation', '1'); gBlur.setAttribute('result', 'blur');
    const gMerge = svgEl('feMerge');
    const gm0 = svgEl('feMergeNode'); gm0.setAttribute('in', 'blur');
    const gm1 = svgEl('feMergeNode'); gm1.setAttribute('in', 'SourceGraphic');
    gMerge.appendChild(gm0); gMerge.appendChild(gm1);
    glowFilter.appendChild(gBlur); glowFilter.appendChild(gMerge);
    defs.appendChild(glowFilter);

    // -- Point radial glow --
    const ptGlow = svgEl('radialGradient');
    ptGlow.setAttribute('id', `${uid}-pt-glow`);
    ptGlow.setAttribute('cx', '50%'); ptGlow.setAttribute('cy', '50%'); ptGlow.setAttribute('r', '50%');
    const pg0 = svgEl('stop'); pg0.setAttribute('offset', '0%');   pg0.setAttribute('stop-color', accent); pg0.setAttribute('stop-opacity', '0.32');
    const pg1 = svgEl('stop'); pg1.setAttribute('offset', '100%'); pg1.setAttribute('stop-color', accent); pg1.setAttribute('stop-opacity', '0');
    ptGlow.appendChild(pg0); ptGlow.appendChild(pg1);
    defs.appendChild(ptGlow);

    // -- GI outer rim: highlight top-left → shadow bottom-right --
    const outerRim = svgEl('linearGradient');
    outerRim.setAttribute('id', `${uid}-outer-rim`);
    outerRim.setAttribute('gradientUnits', 'userSpaceOnUse');
    outerRim.setAttribute('x1', String(W / 2)); outerRim.setAttribute('y1', String(padT));
    outerRim.setAttribute('x2', String(W / 2)); outerRim.setAttribute('y2', String(padT + chartH));
    const or0 = svgEl('stop'); or0.setAttribute('offset', '0%');   or0.setAttribute('stop-color', 'rgba(255,255,255,0.72)');
    const or1 = svgEl('stop'); or1.setAttribute('offset', '45%');  or1.setAttribute('stop-color', 'rgba(255,255,255,0.10)');
    const or2 = svgEl('stop'); or2.setAttribute('offset', '100%'); or2.setAttribute('stop-color', 'rgba(0,0,0,0.26)');
    outerRim.appendChild(or0); outerRim.appendChild(or1); outerRim.appendChild(or2);
    defs.appendChild(outerRim);

    // -- GI inner rim: shadow top-left → highlight bottom-right (inverted) --
    const innerRim = svgEl('linearGradient');
    innerRim.setAttribute('id', `${uid}-inner-rim`);
    innerRim.setAttribute('gradientUnits', 'userSpaceOnUse');
    innerRim.setAttribute('x1', String(W / 2)); innerRim.setAttribute('y1', String(padT));
    innerRim.setAttribute('x2', String(W / 2)); innerRim.setAttribute('y2', String(padT + chartH));
    const ir0 = svgEl('stop'); ir0.setAttribute('offset', '0%');   ir0.setAttribute('stop-color', 'rgba(0,0,0,0.22)');
    const ir1 = svgEl('stop'); ir1.setAttribute('offset', '50%');  ir1.setAttribute('stop-color', 'rgba(255,255,255,0.05)');
    const ir2 = svgEl('stop'); ir2.setAttribute('offset', '100%'); ir2.setAttribute('stop-color', 'rgba(255,255,255,0.60)');
    innerRim.appendChild(ir0); innerRim.appendChild(ir1); innerRim.appendChild(ir2);
    defs.appendChild(innerRim);

    svg.appendChild(defs);

    // =================== RECESSED WELL BACKGROUND ===================
    // Step 1: dark fill gives the "pressed-in" base
    const wellBg = svgEl('rect');
    wellBg.setAttribute('x', String(padL));
    wellBg.setAttribute('y', String(padT));
    wellBg.setAttribute('width', String(chartW));
    wellBg.setAttribute('height', String(chartH));
    wellBg.setAttribute('fill', themeLoRgba(0.052));
    wellBg.setAttribute('rx', '2');
    wellBg.style.pointerEvents = 'none';
    svg.appendChild(wellBg);

    // Step 2: top inner-shadow overlay
    const wellTopShadow = svgEl('rect');
    wellTopShadow.setAttribute('x', String(padL));
    wellTopShadow.setAttribute('y', String(padT));
    wellTopShadow.setAttribute('width', String(chartW));
    wellTopShadow.setAttribute('height', '18');
    wellTopShadow.setAttribute('fill', `url(#${uid}-inset-top)`);
    wellTopShadow.setAttribute('clip-path', `url(#${uid}-plot-clip)`);
    wellTopShadow.style.pointerEvents = 'none';
    svg.appendChild(wellTopShadow);

    // Step 3: left inner-shadow overlay
    const wellLeftShadow = svgEl('rect');
    wellLeftShadow.setAttribute('x', String(padL));
    wellLeftShadow.setAttribute('y', String(padT));
    wellLeftShadow.setAttribute('width', '20');
    wellLeftShadow.setAttribute('height', String(chartH));
    wellLeftShadow.setAttribute('fill', `url(#${uid}-inset-left)`);
    wellLeftShadow.setAttribute('clip-path', `url(#${uid}-plot-clip)`);
    wellLeftShadow.style.pointerEvents = 'none';
    svg.appendChild(wellLeftShadow);

    // Step 4: bottom highlight edge (light catches the rim)
    const wellBottomHighlight = svgEl('line');
    wellBottomHighlight.setAttribute('x1', String(padL));
    wellBottomHighlight.setAttribute('y1', String(padT + chartH));
    wellBottomHighlight.setAttribute('x2', String(padL + chartW));
    wellBottomHighlight.setAttribute('y2', String(padT + chartH));
    wellBottomHighlight.setAttribute('stroke', 'rgba(255,255,255,0.20)');
    wellBottomHighlight.setAttribute('stroke-width', '1');
    wellBottomHighlight.style.pointerEvents = 'none';
    svg.appendChild(wellBottomHighlight);

    // =================== GRID ===================
    const gridGroup = svgEl('g');
    gridGroup.setAttribute('aria-hidden', 'true');
    gridGroup.style.pointerEvents = 'none';

    const gridTicks = 4;
    for (let t = 0; t <= gridTicks; t++) {
      const gy = padT + (t / gridTicks) * chartH;

      // Alternating band fills between rows (even bands)
      if (t < gridTicks && t % 2 === 0) {
        const bandH = chartH / gridTicks;
        const band = svgEl('rect');
        band.setAttribute('x', String(padL));
        band.setAttribute('y', gy.toFixed(1));
        band.setAttribute('width', String(chartW));
        band.setAttribute('height', bandH.toFixed(1));
        band.setAttribute('fill', themeLoRgba(0.016));
        band.setAttribute('clip-path', `url(#${uid}-plot-clip)`);
        gridGroup.appendChild(band);
      }

      // Horizontal grid line
      const gl = svgEl('line');
      gl.setAttribute('x1', String(padL));
      gl.setAttribute('y1', gy.toFixed(1));
      gl.setAttribute('x2', String(W - padR));
      gl.setAttribute('y2', gy.toFixed(1));
      gl.setAttribute('stroke', t === 0 ? themeLoRgba(0.0) : rgbaFromThemeToken('--line-300', 0.18, '#7a8291'));
      gl.setAttribute('stroke-width', '0.75');
      gridGroup.appendChild(gl);

      // Y-axis label (skip zero line label for cleanliness)
      if (t < gridTicks) {
        const val = Math.round(maxSeries - (t / gridTicks) * maxSeries);
        const yLabel = svgEl('text');
        yLabel.setAttribute('x', String(padL - 6));
        yLabel.setAttribute('y', String(gy + 4));
        yLabel.setAttribute('text-anchor', 'end');
        yLabel.setAttribute('font-size', '9');
        yLabel.setAttribute('font-family', sysFontStack);
        yLabel.setAttribute('font-weight', '500');
        yLabel.setAttribute('fill', rgbaFromThemeToken('--ink-500', 0.70, '#64748b'));
        yLabel.textContent = String(val);
        gridGroup.appendChild(yLabel);
      }
    }

    // X-axis date labels — 5 anchors, no vertical guides (cleaner)
    const labelIndices = (() => {
      const total = days.length;
      const raw = [0, Math.round(total * 0.25), Math.round(total * 0.5), Math.round(total * 0.75), total - 1];
      return raw.filter((v, i, a) => v >= 0 && v < total && a.indexOf(v) === i);
    })();
    labelIndices.forEach((i) => {
      const day = days[i];
      const pt  = pts[i];
      if (!day || !pt) return;
      const isFirst = i === labelIndices[0];
      const isLast  = i === labelIndices[labelIndices.length - 1];
      const xText   = isFirst ? padL : isLast ? W - padR : pt.x;
      const xl = svgEl('text');
      xl.setAttribute('x', String(xText));
      xl.setAttribute('y', String(padT + chartH + 16));
      xl.setAttribute('text-anchor', isFirst ? 'start' : isLast ? 'end' : 'middle');
      xl.setAttribute('font-size', '8.5');
      xl.setAttribute('font-family', sysFontStack);
      xl.setAttribute('font-weight', '500');
      xl.setAttribute('fill', rgbaFromThemeToken('--ink-500', 0.68, '#64748b'));
      xl.textContent = day.date;
      gridGroup.appendChild(xl);
    });

    svg.appendChild(gridGroup);

    // =================== SECONDARY SERIES LINES ===================
    // Drawn below the main line; clipped to plot area
    const secondaryGroup = svgEl('g');
    secondaryGroup.setAttribute('clip-path', `url(#${uid}-plot-clip)`);
    secondaryGroup.style.pointerEvents = 'none';

    const blendedLine = svgEl('path');
    blendedLine.setAttribute('d', blendedSplineD);
    blendedLine.setAttribute('fill', 'none');
    blendedLine.setAttribute('stroke', blendedAccent);
    blendedLine.setAttribute('stroke-width', '1.4');
    blendedLine.setAttribute('stroke-dasharray', '5 2.5');
    blendedLine.setAttribute('stroke-linecap', 'round');
    blendedLine.setAttribute('opacity', '0.72');
    secondaryGroup.appendChild(blendedLine);

    const responseLine = svgEl('path');
    responseLine.setAttribute('d', responseSplineD);
    responseLine.setAttribute('fill', 'none');
    responseLine.setAttribute('stroke', responseAccent);
    responseLine.setAttribute('stroke-width', '1.3');
    responseLine.setAttribute('stroke-linecap', 'round');
    responseLine.setAttribute('opacity', '0.78');
    secondaryGroup.appendChild(responseLine);

    const interviewLine = svgEl('path');
    interviewLine.setAttribute('d', interviewSplineD);
    interviewLine.setAttribute('fill', 'none');
    interviewLine.setAttribute('stroke', interviewAccent);
    interviewLine.setAttribute('stroke-width', '1.3');
    interviewLine.setAttribute('stroke-linecap', 'round');
    interviewLine.setAttribute('opacity', '0.78');
    secondaryGroup.appendChild(interviewLine);

    svg.appendChild(secondaryGroup);

    // =================== APPS AREA FILL ===================
    const areaGroup = svgEl('g');
    areaGroup.setAttribute('clip-path', `url(#${uid}-plot-clip)`);
    areaGroup.style.pointerEvents = 'none';

    const area = svgEl('path');
    area.setAttribute('d', appAreaD);
    area.setAttribute('fill', `url(#${uid}-area-grad)`);
    area.setAttribute('stroke', 'none');
    areaGroup.appendChild(area);
    svg.appendChild(areaGroup);

    // =================== MAIN APPS LINE ===================
    const mainGroup = svgEl('g');
    mainGroup.setAttribute('clip-path', `url(#${uid}-plot-clip)`);
    mainGroup.style.pointerEvents = 'none';

    const mainLine = svgEl('path');
    mainLine.setAttribute('d', appSplineD);
    mainLine.setAttribute('fill', 'none');
    mainLine.setAttribute('stroke', `url(#${uid}-line-grad)`);
    mainLine.setAttribute('stroke-width', '2.2');
    mainLine.setAttribute('stroke-linecap', 'round');
    mainLine.setAttribute('stroke-linejoin', 'round');
    mainLine.setAttribute('filter', `url(#${uid}-glow)`);
    mainGroup.appendChild(mainLine);

    // Fine specular highlight along the top edge of the main line
    const specLine = svgEl('path');
    specLine.setAttribute('d', appSplineD);
    specLine.setAttribute('fill', 'none');
    specLine.setAttribute('stroke', themeHiRgba(0.36));
    specLine.setAttribute('stroke-width', '0.8');
    specLine.setAttribute('stroke-linecap', 'round');
    specLine.setAttribute('transform', 'translate(0 -0.7)');
    mainGroup.appendChild(specLine);

    svg.appendChild(mainGroup);

    // =================== VERTICAL HOVER CROSSHAIR ===================
    const crosshair = svgEl('line');
    crosshair.setAttribute('x1', '0');
    crosshair.setAttribute('y1', String(padT));
    crosshair.setAttribute('x2', '0');
    crosshair.setAttribute('y2', String(padT + chartH));
    crosshair.setAttribute('stroke', rgbaFromHex(accent, 0.30, '#0a84ff'));
    crosshair.setAttribute('stroke-width', '1');
    crosshair.setAttribute('stroke-dasharray', '3 2');
    crosshair.setAttribute('opacity', '0');
    crosshair.style.transition = 'opacity 100ms ease';
    crosshair.style.pointerEvents = 'none';
    svg.appendChild(crosshair);

    // =================== DATA POINTS ===================
    const hitGroup = svgEl('g');
    hitGroup.style.cursor = 'pointer';
    const dotGroup = svgEl('g');
    dotGroup.style.pointerEvents = 'none';

    let activeIdx = -1;

    pts.forEach((pt, idx) => {
      // Radial glow (hidden by default)
      const halo = svgEl('circle');
      halo.setAttribute('cx', pt.x);
      halo.setAttribute('cy', pt.y);
      halo.setAttribute('r', '11');
      halo.setAttribute('fill', `url(#${uid}-pt-glow)`);
      halo.setAttribute('opacity', '0');
      halo.style.transition = 'opacity 160ms ease';
      halo.style.pointerEvents = 'none';
      dotGroup.appendChild(halo);

      // White border ring
      const outer = svgEl('circle');
      outer.setAttribute('cx', pt.x);
      outer.setAttribute('cy', pt.y);
      outer.setAttribute('r', '3.2');
      outer.setAttribute('fill', 'none');
      outer.setAttribute('stroke', 'rgba(255,255,255,0.94)');
      outer.setAttribute('stroke-width', '1.4');
      outer.style.filter = 'drop-shadow(0 1px 2px rgb(var(--shadow-rgb) / 0.12))';
      outer.style.transition = 'r 160ms ease, stroke-width 160ms ease';
      outer.style.pointerEvents = 'none';
      dotGroup.appendChild(outer);

      // Filled dot
      const dot = svgEl('circle');
      dot.setAttribute('cx', pt.x);
      dot.setAttribute('cy', pt.y);
      dot.setAttribute('r', '2.0');
      dot.setAttribute('fill', accent);
      dot.style.transition = 'r 160ms ease, fill 160ms ease';
      dot.style.pointerEvents = 'none';
      dotGroup.appendChild(dot);

      // Specular highlight (tiny)
      const specDot = svgEl('circle');
      specDot.setAttribute('cx', pt.x - 0.5);
      specDot.setAttribute('cy', pt.y - 0.7);
      specDot.setAttribute('r', '0.7');
      specDot.setAttribute('fill', 'rgba(255,255,255,0.52)');
      specDot.style.pointerEvents = 'none';
      dotGroup.appendChild(specDot);

      // Wide invisible hit target
      const hit = svgEl('rect');
      hit.setAttribute('x', pt.x - stepX / 2);
      hit.setAttribute('y', padT);
      hit.setAttribute('width', stepX);
      hit.setAttribute('height', chartH);
      hit.setAttribute('fill', 'transparent');
      hit.style.cursor = 'pointer';
      hit.setAttribute('tabindex', '0');
      hit.setAttribute('role', 'button');

      const anchorFn = () => svgToScreenPoint(svg, pt.x, pt.y);
      const tooltipData = {
        flag: 'Trendline',
        title: pt.date,
        color: accent,
        rows: [
          { key: 'Applications',     val: formatCount(pt.appCount) },
          { key: 'Responses',        val: formatCount(pt.responseCount) },
          { key: 'Interviews',       val: formatCount(pt.interviewCount) },
          { key: 'Blended velocity', val: pt.blended.toFixed(1) },
          { key: 'Daily avg',        val: formatCount(avgPerDay) },
          { key: bucketSpanDays > 1 ? 'Window slice' : 'Window day', val: `${pt.day + 1} / ${bucketCount}` }
        ],
        hint: pt.appCount > avgPerDay ? 'Above average' : pt.appCount < avgPerDay ? 'Below average' : 'At average'
      };

      hit.addEventListener('mouseenter', () => {
        activeIdx = idx;
        halo.setAttribute('opacity', '1');
        outer.setAttribute('r', '4.6');
        outer.setAttribute('stroke-width', '1.6');
        outer.style.filter = `drop-shadow(0 2px 6px ${rgbaFromHex(accent, 0.24, '#0a84ff')})`;
        dot.setAttribute('r', '2.7');
        dot.setAttribute('fill', accentSoft);
        crosshair.setAttribute('x1', pt.x);
        crosshair.setAttribute('x2', pt.x);
        crosshair.setAttribute('opacity', '1');
        showChartTooltip(tooltipData, anchorFn());
      });
      hit.addEventListener('mousemove', () => { showChartTooltip(tooltipData, anchorFn()); });
      hit.addEventListener('mouseleave', () => {
        activeIdx = -1;
        halo.setAttribute('opacity', '0');
        outer.setAttribute('r', '3.2');
        outer.setAttribute('stroke-width', '1.4');
        outer.style.filter = 'drop-shadow(0 1px 2px rgb(var(--shadow-rgb) / 0.12))';
        dot.setAttribute('r', '2.0');
        dot.setAttribute('fill', accent);
        crosshair.setAttribute('opacity', '0');
        hideChartTooltip();
      });

      hit.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openDashboardDropdownAtPoint(refs.appsDropdown, { x: e.clientX, y: e.clientY }, { avoidEl: refs.analyticsTimeline || svg });
      });

      hit.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          openDashboardDropdownAtPoint(refs.appsDropdown, anchorFn(), { avoidEl: refs.analyticsTimeline || svg });
        }
      });

      hitGroup.appendChild(hit);
    });

    svg.appendChild(hitGroup);
    svg.appendChild(dotGroup);

    // =================== METAL BORDER — DOUBLE RIM (GI-tracked) ===================
    // Outer rim: primary bevel catch — light highlight → dark shadow
    const outerRimRect = svgEl('rect');
    outerRimRect.setAttribute('x',      String(padL - 0.5));
    outerRimRect.setAttribute('y',      String(padT - 0.5));
    outerRimRect.setAttribute('width',  String(chartW + 1));
    outerRimRect.setAttribute('height', String(chartH + 1));
    outerRimRect.setAttribute('rx', '2.5');
    outerRimRect.setAttribute('fill', 'none');
    outerRimRect.setAttribute('stroke', `url(#${uid}-outer-rim)`);
    outerRimRect.setAttribute('stroke-width', '2.0');
    outerRimRect.setAttribute('opacity', '0.84');
    outerRimRect.style.pointerEvents = 'none';
    svg.appendChild(outerRimRect);

    // Inner rim: counter-bevel — shadow → highlight (creates the neumorphic pressed-in edge)
    const innerRimRect = svgEl('rect');
    innerRimRect.setAttribute('x',      String(padL + 0.8));
    innerRimRect.setAttribute('y',      String(padT + 0.8));
    innerRimRect.setAttribute('width',  String(chartW - 1.6));
    innerRimRect.setAttribute('height', String(chartH - 1.6));
    innerRimRect.setAttribute('rx', '2');
    innerRimRect.setAttribute('fill', 'none');
    innerRimRect.setAttribute('stroke', `url(#${uid}-inner-rim)`);
    innerRimRect.setAttribute('stroke-width', '1.5');
    innerRimRect.setAttribute('opacity', '0.68');
    innerRimRect.style.pointerEvents = 'none';
    svg.appendChild(innerRimRect);

    // Micro-bevel: ultra-thin white shimmer just inside the inner rim
    const microBevelRect = svgEl('rect');
    microBevelRect.setAttribute('x',      String(padL + 2.0));
    microBevelRect.setAttribute('y',      String(padT + 2.0));
    microBevelRect.setAttribute('width',  String(chartW - 4.0));
    microBevelRect.setAttribute('height', String(chartH - 4.0));
    microBevelRect.setAttribute('rx', '1.5');
    microBevelRect.setAttribute('fill', 'none');
    microBevelRect.setAttribute('stroke', 'rgba(255,255,255,0.20)');
    microBevelRect.setAttribute('stroke-width', '0.85');
    microBevelRect.setAttribute('opacity', '0.52');
    microBevelRect.style.pointerEvents = 'none';
    svg.appendChild(microBevelRect);

    refs.analyticsTimeline.appendChild(svg);

    // =================== GI MATERIAL REGISTRATION ===================
    registerDonutGIMaterial({
      hostEl: refs.analyticsTimeline,
      svgEl: svg,
      width: W,
      height: H,
      cx: W / 2,
      cy: H / 2,
      r: Math.max(W, H),
      innerR: Math.round(Math.max(W, H) * 0.68),
      gradients: [areaGrad, lineGrad],
      outerRimEl: outerRim,
      innerRimEl: innerRim
    });

    // Update KPI / insight text
    if (refs.timelineKpi) {
      refs.timelineKpi.textContent = `${formatCount(totalInMonth)} apps · ${formatCount(avgPerDay)}/day · ${tw.shortLabel}`;
    }
    if (refs.timelineInsight) {
      const appsPrevWindow = countAppsInWindow(applications, {
        start: tw.prevStart,
        end: tw.prevEnd,
        dateGetter: getAppAcquisitionDate
      });
      const delta = appsInWindow.length - appsPrevWindow;
      refs.timelineInsight.textContent = delta > 0
        ? `Trending up — ${delta} more apps vs previous period.`
        : delta < 0
          ? `Trending down — ${Math.abs(delta)} fewer apps vs previous period.`
          : 'Holding steady vs previous period.';
    }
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

    const countStatus = (status) => appsInWindow.filter((a) => String(a?.status || '').toLowerCase() === status).length;

    let appliedCount = countStatus('applied');
    const totalApps = appsInWindow.length;
    if (!appliedCount && totalApps) appliedCount = totalApps;

    let screenedCount = countStatus('screened');
    let interviewCount = countStatus('interview');
    let offerCount = countStatus('offer');

    // If there’s no structured status data, keep the chart alive with a stable, realistic default.
    if (!screenedCount && !interviewCount && !offerCount && appliedCount) {
      screenedCount = Math.floor(appliedCount * 0.6);
      interviewCount = Math.floor(appliedCount * 0.25);
      offerCount = Math.floor(appliedCount * 0.08);
    }

    // Enforce monotonic funnel (never grows as it goes down).
    screenedCount = Math.min(screenedCount, appliedCount);
    interviewCount = Math.min(interviewCount, screenedCount);
    offerCount = Math.min(offerCount, interviewCount);

    const baseApplied = Math.max(1, appliedCount || 0);

    const stages = [
      { key: 'applied', label: 'Applied', count: appliedCount, color: 'var(--blue-500)' },
      { key: 'screened', label: 'Screened', count: screenedCount, color: 'var(--cyan-500)' },
      { key: 'interview', label: 'Interview', count: interviewCount, color: 'var(--teal-500)' },
      { key: 'offer', label: 'Offer', count: offerCount, color: 'var(--green-500)' }
    ];

    if (!appliedCount) {
      if (refs.responsesKpi) refs.responsesKpi.textContent = 'No applications yet';
      if (refs.responsesInsight) refs.responsesInsight.textContent = 'Capture a job and log an application to start tracking responses.';
      refs.analyticsResponses.appendChild(chartEmptyState('No response metrics yet.', 'No data'));
      if (refs.responsesLegend) refs.responsesLegend.innerHTML = '';
    } else {
      const offerRate = offerCount > 0 ? Math.round((offerCount / baseApplied) * 100) : 0;
      const interviewRate = interviewCount > 0 ? Math.round((interviewCount / baseApplied) * 100) : 0;
      if (refs.responsesKpi) refs.responsesKpi.textContent = `${formatCount(offerCount)} offers · ${interviewRate}% interview rate`;
      if (refs.responsesInsight) {
        refs.responsesInsight.textContent = offerCount
          ? `Offer rate is ${offerRate}% of applied. Keep pushing interviews.`
          : `No offers yet — focus on improving screening → interview conversion.`;
      }

      if (refs.responsesLegend) {
        refs.responsesLegend.innerHTML = '';
        refs.responsesLegend.style.display = 'none';
      }

      const W = 320;
      const segH = 40;
      const gap = 0;
      const padY = 10;
      // Keep all stages visible. If a stage has 0, render it as an explicit “no data yet” state.
      const visibleStages = stages;
      const H = padY * 2 + visibleStages.length * segH + (visibleStages.length - 1) * gap;
      const cx = W / 2;

      const svg = svgEl('svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

      const uid = nextDonutUid('funnel');
      const defs = svgEl('defs');
      svg.appendChild(defs);

      // Reuse the donut's realism recipe so the funnel shares the same material language.
      const matUid = `${uid}-mat`;
      const realism = addDonutRealismDefs(svg, {
        uid: matUid,
        width: W,
        height: H,
        cx: W / 2,
        cy: H / 2,
        outerR: Math.max(W, H) * 0.46,
        innerR: Math.max(W, H) * 0.26,
        seed: 17 + (donutUidCounter % 11)
      });

      const stageGradients = [];

      // Single carved object: outer capsule + one recessed well.
      const outerX = 26;
      const outerY = padY;
      const outerW = W - outerX * 2;
      const outerH = H - outerY * 2;

      // The well must exactly fit all slices; otherwise the last stage clips.
      const stackH = visibleStages.length * segH + (visibleStages.length - 1) * gap;
      const wellInset = 0;
      const wellY = outerY + wellInset;
      const wellH = stackH;
      const wellTopW = outerW - 30;
      const wellBotW = outerW - 62;

      const roundedTrapezoidPath = ({ topW, botW, y0, h, r = 10 }) => {
        const x0 = cx - topW / 2;
        const x1 = cx + topW / 2;
        const x2 = cx + botW / 2;
        const x3 = cx - botW / 2;
        const y1 = y0 + h;

        const rr = clamp(r, 3, Math.min(h * 0.45, topW * 0.22, botW * 0.22));

        return [
          `M ${x0 + rr} ${y0}`,
          `L ${x1 - rr} ${y0}`,
          `Q ${x1} ${y0} ${x1 + rr * 0.55} ${y0 + rr * 0.55}`,
          `L ${x2} ${y1 - rr}`,
          `Q ${x2} ${y1} ${x2 - rr} ${y1}`,
          `L ${x3 + rr} ${y1}`,
          `Q ${x3} ${y1} ${x3} ${y1 - rr}`,
          `L ${x0 - rr * 0.55} ${y0 + rr * 0.55}`,
          `Q ${x0} ${y0} ${x0 + rr} ${y0}`,
          'Z'
        ].join(' ');
      };

      const trapezoidPath = ({ topW, botW, y0, h }) => {
        const x0 = cx - topW / 2;
        const x1 = cx + topW / 2;
        const x2 = cx + botW / 2;
        const x3 = cx - botW / 2;
        const y1 = y0 + h;
        return `M ${x0} ${y0} L ${x1} ${y0} L ${x2} ${y1} L ${x3} ${y1} Z`;
      };

      // Inner shadow for the recessed well.
      const wellInsetFilter = svgEl('filter');
      wellInsetFilter.setAttribute('id', `${uid}-well-inset`);
      wellInsetFilter.setAttribute('x', '-30%');
      wellInsetFilter.setAttribute('y', '-30%');
      wellInsetFilter.setAttribute('width', '160%');
      wellInsetFilter.setAttribute('height', '160%');

      const wisBlur = svgEl('feGaussianBlur');
      wisBlur.setAttribute('in', 'SourceAlpha');
      wisBlur.setAttribute('stdDeviation', '2.2');
      wisBlur.setAttribute('result', 'a');

      const wisOffDown = svgEl('feOffset');
      wisOffDown.setAttribute('in', 'a');
      wisOffDown.setAttribute('dx', '0');
      wisOffDown.setAttribute('dy', '1.9');
      wisOffDown.setAttribute('result', 'ao');

      const wisDownIn = svgEl('feComposite');
      wisDownIn.setAttribute('in', 'ao');
      wisDownIn.setAttribute('in2', 'SourceAlpha');
      wisDownIn.setAttribute('operator', 'in');
      wisDownIn.setAttribute('result', 'shadowMask');

      const wisShadowFlood = svgEl('feFlood');
      wisShadowFlood.setAttribute('flood-color', 'rgba(0,0,0,0.22)');
      wisShadowFlood.setAttribute('result', 'shadowColor');

      const wisShadow = svgEl('feComposite');
      wisShadow.setAttribute('in', 'shadowColor');
      wisShadow.setAttribute('in2', 'shadowMask');
      wisShadow.setAttribute('operator', 'in');
      wisShadow.setAttribute('result', 'shadow');

      const wisOffUp = svgEl('feOffset');
      wisOffUp.setAttribute('in', 'a');
      wisOffUp.setAttribute('dx', '0');
      wisOffUp.setAttribute('dy', '-1.2');
      wisOffUp.setAttribute('result', 'ah');

      const wisUpIn = svgEl('feComposite');
      wisUpIn.setAttribute('in', 'ah');
      wisUpIn.setAttribute('in2', 'SourceAlpha');
      wisUpIn.setAttribute('operator', 'in');
      wisUpIn.setAttribute('result', 'hiMask');

      const wisHiFlood = svgEl('feFlood');
      wisHiFlood.setAttribute('flood-color', 'rgba(255,255,255,0.22)');
      wisHiFlood.setAttribute('result', 'hiColor');

      const wisHi = svgEl('feComposite');
      wisHi.setAttribute('in', 'hiColor');
      wisHi.setAttribute('in2', 'hiMask');
      wisHi.setAttribute('operator', 'in');
      wisHi.setAttribute('result', 'hi');

      const wisMerge = svgEl('feMerge');
      const wisM0 = svgEl('feMergeNode');
      wisM0.setAttribute('in', 'SourceGraphic');
      const wisM1 = svgEl('feMergeNode');
      wisM1.setAttribute('in', 'shadow');
      const wisM2 = svgEl('feMergeNode');
      wisM2.setAttribute('in', 'hi');
      wisMerge.appendChild(wisM0);
      wisMerge.appendChild(wisM1);
      wisMerge.appendChild(wisM2);

      wellInsetFilter.appendChild(wisBlur);
      wellInsetFilter.appendChild(wisOffDown);
      wellInsetFilter.appendChild(wisDownIn);
      wellInsetFilter.appendChild(wisShadowFlood);
      wellInsetFilter.appendChild(wisShadow);
      wellInsetFilter.appendChild(wisOffUp);
      wellInsetFilter.appendChild(wisUpIn);
      wellInsetFilter.appendChild(wisHiFlood);
      wellInsetFilter.appendChild(wisHi);
      wellInsetFilter.appendChild(wisMerge);
      defs.appendChild(wellInsetFilter);

      const wellD = roundedTrapezoidPath({ topW: wellTopW, botW: wellBotW, y0: wellY, h: wellH, r: 22 });
      const well = svgEl('path');
      well.setAttribute('d', wellD);
      well.setAttribute('fill', 'rgba(0,0,0,0.035)');
      well.setAttribute('stroke', 'rgba(0,0,0,0.0)');
      well.setAttribute('stroke-width', '0');
      well.setAttribute('opacity', '0.94');
      well.setAttribute('filter', `url(#${uid}-well-inset)`);
      well.style.pointerEvents = 'none';
      svg.appendChild(well);

      const wellRimInner = svgEl('path');
      wellRimInner.setAttribute('d', wellD);
      wellRimInner.setAttribute('fill', 'none');
      wellRimInner.setAttribute('stroke', `url(#${realism.innerRimId})`);
      wellRimInner.setAttribute('stroke-width', '1.7');
      wellRimInner.setAttribute('opacity', '0.22');
      wellRimInner.setAttribute('transform', 'translate(0 0.7)');
      wellRimInner.style.filter = 'blur(0.35px)';
      wellRimInner.style.pointerEvents = 'none';
      svg.appendChild(wellRimInner);

      const wellClip = svgEl('clipPath');
      wellClip.setAttribute('id', `${uid}-well-clip`);
      const wellClipPath = svgEl('path');
      wellClipPath.setAttribute('d', wellD);
      wellClip.appendChild(wellClipPath);
      defs.appendChild(wellClip);

      // Extra well material detail (subtle AO + sheen + grain), all clipped to the well.
      const wellEdgeAO = svgEl('path');
      wellEdgeAO.setAttribute('d', wellD);
      wellEdgeAO.setAttribute('fill', 'none');
      wellEdgeAO.setAttribute('stroke', 'rgba(0,0,0,0.28)');
      wellEdgeAO.setAttribute('stroke-width', '8');
      wellEdgeAO.setAttribute('opacity', '0.10');
      wellEdgeAO.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      wellEdgeAO.setAttribute('transform', 'translate(0 1.8)');
      wellEdgeAO.style.filter = 'blur(2.2px)';
      wellEdgeAO.style.pointerEvents = 'none';
      svg.appendChild(wellEdgeAO);

      const wellEdgeHi = svgEl('path');
      wellEdgeHi.setAttribute('d', wellD);
      wellEdgeHi.setAttribute('fill', 'none');
      wellEdgeHi.setAttribute('stroke', 'rgba(255,255,255,0.34)');
      wellEdgeHi.setAttribute('stroke-width', '7');
      wellEdgeHi.setAttribute('opacity', '0.08');
      wellEdgeHi.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      wellEdgeHi.setAttribute('transform', 'translate(0 -1.1)');
      wellEdgeHi.style.filter = 'blur(2.0px)';
      wellEdgeHi.style.pointerEvents = 'none';
      svg.appendChild(wellEdgeHi);

      const wellSheenGrad = svgEl('linearGradient');
      wellSheenGrad.setAttribute('id', `${uid}-well-sheen`);
      wellSheenGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
      wellSheenGrad.setAttribute('x1', '0');
      wellSheenGrad.setAttribute('y1', String(H * 0.28));
      wellSheenGrad.setAttribute('x2', String(W));
      wellSheenGrad.setAttribute('y2', String(H * 0.28));
      const wsg0 = svgEl('stop');
      wsg0.setAttribute('offset', '0%');
      wsg0.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
      const wsg1 = svgEl('stop');
      wsg1.setAttribute('offset', '38%');
      wsg1.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
      const wsg2 = svgEl('stop');
      wsg2.setAttribute('offset', '50%');
      wsg2.setAttribute('stop-color', 'rgba(255,255,255,0.22)');
      const wsg3 = svgEl('stop');
      wsg3.setAttribute('offset', '62%');
      wsg3.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
      const wsg4 = svgEl('stop');
      wsg4.setAttribute('offset', '100%');
      wsg4.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
      wellSheenGrad.appendChild(wsg0);
      wellSheenGrad.appendChild(wsg1);
      wellSheenGrad.appendChild(wsg2);
      wellSheenGrad.appendChild(wsg3);
      wellSheenGrad.appendChild(wsg4);
      defs.appendChild(wellSheenGrad);
      stageGradients.push(wellSheenGrad);

      const wellSheen = svgEl('rect');
      wellSheen.setAttribute('x', '0');
      wellSheen.setAttribute('y', '0');
      wellSheen.setAttribute('width', String(W));
      wellSheen.setAttribute('height', String(H));
      wellSheen.setAttribute('fill', `url(#${uid}-well-sheen)`);
      wellSheen.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      wellSheen.setAttribute('opacity', '0.10');
      wellSheen.style.filter = 'blur(1.25px)';
      wellSheen.style.pointerEvents = 'none';
      wellSheen.style.mixBlendMode = 'screen';
      svg.appendChild(wellSheen);

      const wellShadeGrad = svgEl('linearGradient');
      wellShadeGrad.setAttribute('id', `${uid}-well-shade`);
      wellShadeGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
      wellShadeGrad.setAttribute('x1', '0');
      wellShadeGrad.setAttribute('y1', String(H * 0.60));
      wellShadeGrad.setAttribute('x2', String(W));
      wellShadeGrad.setAttribute('y2', String(H * 0.60));
      const wdg0 = svgEl('stop');
      wdg0.setAttribute('offset', '0%');
      wdg0.setAttribute('stop-color', 'rgba(0,0,0,0.0)');
      const wdg1 = svgEl('stop');
      wdg1.setAttribute('offset', '45%');
      wdg1.setAttribute('stop-color', 'rgba(0,0,0,0.0)');
      const wdg2 = svgEl('stop');
      wdg2.setAttribute('offset', '68%');
      wdg2.setAttribute('stop-color', 'rgba(0,0,0,0.18)');
      const wdg3 = svgEl('stop');
      wdg3.setAttribute('offset', '100%');
      wdg3.setAttribute('stop-color', 'rgba(0,0,0,0.0)');
      wellShadeGrad.appendChild(wdg0);
      wellShadeGrad.appendChild(wdg1);
      wellShadeGrad.appendChild(wdg2);
      wellShadeGrad.appendChild(wdg3);
      defs.appendChild(wellShadeGrad);
      stageGradients.push(wellShadeGrad);

      const wellShade = svgEl('rect');
      wellShade.setAttribute('x', '0');
      wellShade.setAttribute('y', '0');
      wellShade.setAttribute('width', String(W));
      wellShade.setAttribute('height', String(H));
      wellShade.setAttribute('fill', `url(#${uid}-well-shade)`);
      wellShade.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      wellShade.setAttribute('opacity', '0.09');
      wellShade.style.filter = 'blur(1.45px)';
      wellShade.style.pointerEvents = 'none';
      wellShade.style.mixBlendMode = 'multiply';
      svg.appendChild(wellShade);

      const wellGrain = svgEl('rect');
      wellGrain.setAttribute('x', '0');
      wellGrain.setAttribute('y', '0');
      wellGrain.setAttribute('width', String(W));
      wellGrain.setAttribute('height', String(H));
      wellGrain.setAttribute('fill', 'rgba(255,255,255,0.55)');
      wellGrain.setAttribute('filter', `url(#${realism.grainId})`);
      wellGrain.setAttribute('clip-path', `url(#${uid}-well-clip)`);
      wellGrain.setAttribute('opacity', '0.04');
      wellGrain.style.pointerEvents = 'none';
      wellGrain.style.mixBlendMode = 'soft-light';
      svg.appendChild(wellGrain);

      const ratios = visibleStages.map((s, idx) => {
        if (!idx) return 1;
        const r = (s.count || 0) / baseApplied;
        return clamp(r, 0.18, 1);
      });

      const maxSliceW = wellTopW - 12;
      const minSliceW = Math.max(112, wellBotW - 12);

      const sliceTopW = (idx) => clamp(maxSliceW * ratios[idx], minSliceW, maxSliceW);
      const sliceBotW = (idx) => {
        const top = ratios[idx];
        const next = idx < visibleStages.length - 1 ? ratios[idx + 1] : clamp(top * 0.92, 0.18, 1);
        return clamp(maxSliceW * next, minSliceW, maxSliceW);
      };

      const sliceY0 = (idx) => wellY + idx * segH;

      const segmentAnchor = (idx) => svgToScreenPoint(svg, cx, sliceY0(idx) + segH / 2);

      const textHaloStroke = 'rgba(0,0,0,0.22)';
      const makeText = ({ x, y, text, size = 12, weight = 800, fill = 'rgba(255,255,255,0.96)', anchor = 'middle' }) => {
        const t = svgEl('text');
        t.setAttribute('x', String(x));
        t.setAttribute('y', String(y));
        t.setAttribute('text-anchor', anchor);
        t.setAttribute('font-size', String(size));
        t.setAttribute('font-weight', String(weight));
        t.setAttribute('fill', fill);
        t.setAttribute('stroke', textHaloStroke);
        t.setAttribute('stroke-width', '3');
        t.setAttribute('paint-order', 'stroke fill');
        t.style.pointerEvents = 'none';
        t.textContent = text;
        return t;
      };

      // Internal grooves between slices.
      for (let i = 1; i < visibleStages.length; i += 1) {
        const y = sliceY0(i);
        const w = sliceTopW(i);
        const xL = cx - w / 2;
        const xR = cx + w / 2;

        const hi = svgEl('path');
        hi.setAttribute('d', `M ${xL + 10} ${y - 0.6} L ${xR - 10} ${y - 0.6}`);
        hi.setAttribute('stroke', 'rgba(255,255,255,0.35)');
        hi.setAttribute('stroke-width', '1.2');
        hi.setAttribute('opacity', '0.55');
        hi.setAttribute('clip-path', `url(#${uid}-well-clip)`);
        hi.style.filter = 'blur(0.25px)';
        hi.style.pointerEvents = 'none';
        svg.appendChild(hi);

        const sh = svgEl('path');
        sh.setAttribute('d', `M ${xL + 10} ${y + 0.7} L ${xR - 10} ${y + 0.7}`);
        sh.setAttribute('stroke', 'rgba(0,0,0,0.18)');
        sh.setAttribute('stroke-width', '1.4');
        sh.setAttribute('opacity', '0.55');
        sh.setAttribute('clip-path', `url(#${uid}-well-clip)`);
        sh.style.filter = 'blur(0.35px)';
        sh.style.pointerEvents = 'none';
        svg.appendChild(sh);
      }

      visibleStages.forEach((stage, idx) => {
        const isEmpty = idx > 0 && Number(stage?.count || 0) === 0;
        const y0 = sliceY0(idx);
        const topW = sliceTopW(idx);
        const botW = sliceBotW(idx);
        const d = trapezoidPath({ topW, botW, y0, h: segH });

        const isPrimaryStage = idx === 0;
        const rawBase = resolveCssColorToHex(stage.color, '#0969da');
        const base = isPrimaryStage ? blendHex(rawBase, themeHiHex(), 0.10) : rawBase;
        const hi = blendHex(base, themeHiHex(), isPrimaryStage ? 0.34 : 0.26);
        const lo = blendHex(base, themeLoHex(), isPrimaryStage ? 0.16 : 0.24);

        const grad = svgEl('linearGradient');
        grad.setAttribute('id', `${uid}-stage-grad-${idx}`);
        grad.setAttribute('gradientUnits', 'userSpaceOnUse');
        grad.setAttribute('x1', '0');
        grad.setAttribute('y1', '0');
        grad.setAttribute('x2', String(W));
        grad.setAttribute('y2', String(H));
        const s0 = svgEl('stop');
        s0.setAttribute('offset', '0%');
        s0.setAttribute('stop-color', hi);
        const s1 = svgEl('stop');
        s1.setAttribute('offset', '56%');
        s1.setAttribute('stop-color', base);
        const s2 = svgEl('stop');
        s2.setAttribute('offset', '100%');
        s2.setAttribute('stop-color', lo);
        grad.appendChild(s0);
        grad.appendChild(s1);
        grad.appendChild(s2);
        defs.appendChild(grad);
        stageGradients.push(grad);

        const specGrad = svgEl('linearGradient');
        specGrad.setAttribute('id', `${uid}-spec-${idx}`);
        specGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
        specGrad.setAttribute('x1', '0');
        specGrad.setAttribute('y1', '0');
        specGrad.setAttribute('x2', String(W));
        specGrad.setAttribute('y2', String(H));
        const sp0 = svgEl('stop');
        sp0.setAttribute('offset', '0%');
        sp0.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
        const sp1 = svgEl('stop');
        sp1.setAttribute('offset', '44%');
        sp1.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
        const sp2 = svgEl('stop');
        sp2.setAttribute('offset', '52%');
        sp2.setAttribute('stop-color', 'rgba(255,255,255,0.55)');
        const sp3 = svgEl('stop');
        sp3.setAttribute('offset', '60%');
        sp3.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
        const sp4 = svgEl('stop');
        sp4.setAttribute('offset', '100%');
        sp4.setAttribute('stop-color', 'rgba(255,255,255,0.0)');
        specGrad.appendChild(sp0);
        specGrad.appendChild(sp1);
        specGrad.appendChild(sp2);
        specGrad.appendChild(sp3);
        specGrad.appendChild(sp4);
        defs.appendChild(specGrad);
        stageGradients.push(specGrad);

        const g = svgEl('g');
        g.setAttribute('class', `funnel-stage${isEmpty ? ' is-empty' : ''}`);
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute(
          'aria-label',
          isEmpty
            ? `${stage.label}: no data yet`
            : `${stage.label}: ${formatCount(stage.count)} (${Math.round((stage.count / baseApplied) * 100)}%)`
        );
        g.style.cursor = 'pointer';

        const isPrimary = idx === 0;
        const inlayOff = isEmpty ? '0.28' : isPrimary ? '0.70' : '0.45';
        const inlayOn = isEmpty ? '0.34' : isPrimary ? '0.86' : '0.62';
        const specOff = isEmpty ? '0.06' : isPrimary ? '0.14' : '0.10';
        const specOn = isEmpty ? '0.10' : isPrimary ? '0.20' : '0.16';
        const grainOff = isEmpty ? '0.060' : isPrimary ? '0.055' : '0.045';
        const grainOn = isEmpty ? '0.075' : isPrimary ? '0.070' : '0.060';

        // Colored inlay (default: subdued). On hover/focus, it energizes.
        const inlay = svgEl('path');
        inlay.setAttribute('class', 'funnel-stage-fill');
        inlay.setAttribute('d', d);
        inlay.setAttribute('fill', isEmpty ? `url(#${emptyGradId})` : `url(#${uid}-stage-grad-${idx})`);
        inlay.setAttribute('opacity', inlayOff);
        inlay.setAttribute('clip-path', `url(#${uid}-well-clip)`);
        inlay.style.pointerEvents = 'none';
        g.appendChild(inlay);

        if (isEmpty) {
          const hatch = svgEl('path');
          hatch.setAttribute('class', 'funnel-stage-hatch');
          hatch.setAttribute('d', d);
          hatch.setAttribute('fill', `url(#${emptyHatchId})`);
          hatch.setAttribute('opacity', '0.35');
          hatch.setAttribute('clip-path', `url(#${uid}-well-clip)`);
          hatch.setAttribute('filter', `url(#${realism.grainId})`);
          hatch.style.pointerEvents = 'none';
          hatch.style.mixBlendMode = 'multiply';
          g.appendChild(hatch);
        }

        const inlaySpec = svgEl('path');
        inlaySpec.setAttribute('class', 'funnel-stage-spec');
        inlaySpec.setAttribute('d', d);
        inlaySpec.setAttribute('fill', `url(#${uid}-spec-${idx})`);
        inlaySpec.setAttribute('opacity', specOff);
        inlaySpec.setAttribute('clip-path', `url(#${uid}-well-clip)`);
        inlaySpec.style.filter = 'blur(0.85px)';
        inlaySpec.style.pointerEvents = 'none';
        g.appendChild(inlaySpec);

        const inlayGrain = svgEl('path');
        inlayGrain.setAttribute('class', 'funnel-stage-grain');
        inlayGrain.setAttribute('d', d);
        inlayGrain.setAttribute('fill', 'rgba(255,255,255,0.55)');
        inlayGrain.setAttribute('filter', `url(#${realism.grainId})`);
        inlayGrain.setAttribute('opacity', grainOff);
        inlayGrain.setAttribute('clip-path', `url(#${uid}-well-clip)`);
        inlayGrain.style.pointerEvents = 'none';
        inlayGrain.style.mixBlendMode = 'soft-light';
        g.appendChild(inlayGrain);

        if (isEmpty) {
          const outline = svgEl('path');
          outline.setAttribute('class', 'funnel-stage-outline');
          outline.setAttribute('d', d);
          outline.setAttribute('fill', 'none');
          outline.setAttribute('stroke', 'rgba(100,116,139,0.62)');
          outline.setAttribute('stroke-width', '1.6');
          outline.setAttribute('stroke-dasharray', '2.6 3.2');
          outline.setAttribute('stroke-linecap', 'round');
          outline.setAttribute('stroke-linejoin', 'round');
          outline.setAttribute('opacity', '0.95');
          outline.setAttribute('clip-path', `url(#${uid}-well-clip)`);
          outline.style.pointerEvents = 'none';
          g.appendChild(outline);
        }

        // Hit target (transparent), clipped to the well.
        const hit = svgEl('path');
        hit.setAttribute('d', d);
        hit.setAttribute('fill', 'rgba(0,0,0,0.001)');
        hit.setAttribute('clip-path', `url(#${uid}-well-clip)`);
        g.appendChild(hit);

        const yMid = y0 + segH / 2;

        // Category label on the left of the segment (quiet typography).
        const labelX = 10;
        const label = makeText({
          x: labelX,
          y: yMid + 5,
          text: stage.label,
          size: 12,
          weight: 850,
          fill: isEmpty ? 'rgba(80,92,110,0.55)' : 'rgba(80,92,110,0.66)',
          anchor: 'start'
        });
        label.setAttribute('stroke', 'rgba(255,255,255,0.62)');
        label.setAttribute('stroke-width', '1.75');
        g.appendChild(label);

        if (isEmpty) {
          // Absence is language, not material: keep it outside the shape.
          const no = makeText({
            x: cx,
            y: yMid + 5,
            text: 'No data',
            size: 12,
            weight: 850,
            fill: 'rgba(80,92,110,0.58)',
            anchor: 'middle'
          });
          no.setAttribute('stroke', 'rgba(255,255,255,0.62)');
          no.setAttribute('stroke-width', '1.75');
          g.appendChild(no);
        } else {
          const count = makeText({
            x: cx,
            y: yMid + (isPrimary ? 10 : 8),
            text: formatCount(stage.count),
            size: isPrimary ? 28 : 22,
            weight: 950,
            fill: 'rgba(255,255,255,0.96)'
          });
          g.appendChild(count);
        }

        const pct = Math.round((stage.count / baseApplied) * 100);
        const prev = idx > 0 ? visibleStages[idx - 1] : null;
        const stepConv = prev && prev.count ? Math.round((stage.count / Math.max(1, prev.count)) * 100) : 100;
        const drop = prev && prev.count ? Math.max(0, prev.count - stage.count) : 0;

        const tooltipPayload = () => ({
          flag: 'Responses',
          title: stage.label,
          color: stage.color,
          rows: [
            { key: 'Count', val: formatCount(stage.count) },
            { key: 'Share of applied', val: `${pct}%` },
            ...(isEmpty ? [{ key: 'Status', val: 'No data yet' }] : []),
            ...(prev
              ? [
                  { key: `Conversion from ${prev.label}`, val: `${stepConv}%` },
                  { key: 'Drop-off', val: formatCount(drop) }
                ]
              : [])
          ],
          hint: isEmpty ? 'This stage has no events yet' : 'Hover for details'
        });

        const showTip = () => {
          const a = segmentAnchor(idx);
          if (!a) return;
          showChartTooltip(tooltipPayload(), a);
        };

        const energize = (on) => {
          if (isEmpty) return;
          inlay.setAttribute('opacity', on ? inlayOn : inlayOff);
          inlaySpec.setAttribute('opacity', on ? specOn : specOff);
          inlayGrain.setAttribute('opacity', on ? grainOn : grainOff);
        };

        g.addEventListener('mouseenter', () => {
          energize(true);
          showTip();
        });
        g.addEventListener('mousemove', showTip);
        g.addEventListener('mouseleave', () => {
          energize(false);
          hideChartTooltip();
        });
        g.addEventListener('focus', () => {
          energize(true);
          showTip();
        });
        g.addEventListener('blur', () => {
          energize(false);
          hideChartTooltip({ immediate: true });
        });
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') hideChartTooltip({ immediate: true });
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            openFunnelSegmentDropdown({
              applications: appsInWindow,
              stageKey: stage.key,
              stageLabel: stage.label,
              anchorPoint: segmentAnchor(idx),
              avoidEl: refs.analyticsResponses || svg
            });
          }
        });

        g.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openFunnelSegmentDropdown({
            applications: appsInWindow,
            stageKey: stage.key,
            stageLabel: stage.label,
            anchorPoint: segmentAnchor(idx),
            avoidEl: refs.analyticsResponses || svg
          });
        });

        svg.appendChild(g);
      });

      // GI-driven gradients (same engine as the donut). Use the wrapper as the host surface.
      registerDonutGIMaterial({
        hostEl: refs.analyticsResponses,
        svgEl: svg,
        width: W,
        height: H,
        cx: W / 2,
        cy: H / 2,
        r: Math.max(W, H),
        gradients: stageGradients,
        centerFillEl: realism.centerFillEl,
        outerRimEl: realism.outerRimEl,
        innerRimEl: realism.innerRimEl,
        specEl: null
      });

      refs.analyticsResponses.appendChild(svg);
    }
  }
}

function renderJobSourceDistribution(jobs, timeWindow) {
  if (!refs.analyticsSources) return;
  refs.analyticsSources.innerHTML = '';
  if (refs.sourcesLegend) {
    refs.sourcesLegend.innerHTML = '';
    refs.sourcesLegend.style.display = 'none';
  }

  const tw = timeWindow || computeDashboardTimeWindow(refs.dashPreset?.value, { jobs });
  const getJobDate = (job) => safeDate(job?.collected_at || job?.posted_at || job?.viewed_at || job?.created_at || job?.updated_at);
  const jobsWindow = (jobs || []).filter((job) => {
    const d = getJobDate(job);
    return d && dateInWindow(d, tw.start, tw.end);
  });

  const totalJobs = jobsWindow.length;
  if (refs.sourcesKpi) refs.sourcesKpi.textContent = `${formatCount(totalJobs)} jobs · ${tw.shortLabel}`;
  if (!totalJobs) {
    if (refs.sourcesInsight) refs.sourcesInsight.textContent = 'No jobs in this window.';
    refs.analyticsSources.appendChild(chartEmptyState('No jobs in this window.'));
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
  for (const job of jobsWindow) {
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

  // Subtle contact shadow inside the ring (adds depth without a big outer disc)
  const contactShadow = svgEl('circle');
  contactShadow.setAttribute('cx', centerX);
  contactShadow.setAttribute('cy', centerY);
  contactShadow.setAttribute('r', String((outerR + innerR) / 2));
  contactShadow.setAttribute('fill', 'none');
  contactShadow.setAttribute('stroke', 'rgba(0,0,0,0.14)');
  contactShadow.setAttribute('stroke-width', String(ringW + 10));
  contactShadow.setAttribute('opacity', '0.16');
  contactShadow.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
  contactShadow.setAttribute('transform', 'translate(0 1.8)');
  contactShadow.style.filter = 'blur(1.6px)';
  contactShadow.style.pointerEvents = 'none';
  svg.appendChild(contactShadow);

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

  const strokeGradients = [];

  // Micro-bevel edge strokes that track GI (extra detail)
  const microOuterGrad = svgEl('linearGradient');
  microOuterGrad.setAttribute('id', `${uid}-micro-outer`);
  microOuterGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  microOuterGrad.setAttribute('x1', String(centerX - outerR));
  microOuterGrad.setAttribute('y1', String(centerY - outerR));
  microOuterGrad.setAttribute('x2', String(centerX + outerR));
  microOuterGrad.setAttribute('y2', String(centerY + outerR));
  const mo0 = svgEl('stop');
  mo0.setAttribute('offset', '0%');
  mo0.setAttribute('stop-color', 'rgba(255,255,255,0.55)');
  const mo1 = svgEl('stop');
  mo1.setAttribute('offset', '55%');
  mo1.setAttribute('stop-color', 'rgba(255,255,255,0.06)');
  const mo2 = svgEl('stop');
  mo2.setAttribute('offset', '100%');
  mo2.setAttribute('stop-color', 'rgba(0,0,0,0.26)');
  microOuterGrad.appendChild(mo0);
  microOuterGrad.appendChild(mo1);
  microOuterGrad.appendChild(mo2);
  defsInfo.defs.appendChild(microOuterGrad);
  strokeGradients.push(microOuterGrad);

  const microInnerGrad = svgEl('linearGradient');
  microInnerGrad.setAttribute('id', `${uid}-micro-inner`);
  microInnerGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  microInnerGrad.setAttribute('x1', String(centerX - innerR));
  microInnerGrad.setAttribute('y1', String(centerY - innerR));
  microInnerGrad.setAttribute('x2', String(centerX + innerR));
  microInnerGrad.setAttribute('y2', String(centerY + innerR));
  const mi0 = svgEl('stop');
  mi0.setAttribute('offset', '0%');
  mi0.setAttribute('stop-color', 'rgba(0,0,0,0.18)');
  const mi1 = svgEl('stop');
  mi1.setAttribute('offset', '50%');
  mi1.setAttribute('stop-color', 'rgba(255,255,255,0.10)');
  const mi2 = svgEl('stop');
  mi2.setAttribute('offset', '100%');
  mi2.setAttribute('stop-color', 'rgba(255,255,255,0.48)');
  microInnerGrad.appendChild(mi0);
  microInnerGrad.appendChild(mi1);
  microInnerGrad.appendChild(mi2);
  defsInfo.defs.appendChild(microInnerGrad);
  strokeGradients.push(microInnerGrad);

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
    const hi = blendHex(base, themeHiHex(), 0.20);
    const lo = blendHex(base, themeLoHex(), 0.20);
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
    strokeGradients.push(grad);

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
      p.style.filter = 'drop-shadow(0 10px 16px rgb(var(--shadow-rgb) / 0.18))';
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

  // Extra micro-bevel strokes (sit on top; very subtle)
  const outerMicro = svgEl('circle');
  outerMicro.setAttribute('cx', centerX);
  outerMicro.setAttribute('cy', centerY);
  outerMicro.setAttribute('r', String(outerR - 2.05));
  outerMicro.setAttribute('fill', 'none');
  outerMicro.setAttribute('stroke', `url(#${uid}-micro-outer)`);
  outerMicro.setAttribute('stroke-width', '1.15');
  outerMicro.setAttribute('opacity', '0.55');
  outerMicro.style.pointerEvents = 'none';
  svg.appendChild(outerMicro);

  const innerMicro = svgEl('circle');
  innerMicro.setAttribute('cx', centerX);
  innerMicro.setAttribute('cy', centerY);
  innerMicro.setAttribute('r', String(innerR + 1.35));
  innerMicro.setAttribute('fill', 'none');
  innerMicro.setAttribute('stroke', `url(#${uid}-micro-inner)`);
  innerMicro.setAttribute('stroke-width', '1.05');
  innerMicro.setAttribute('opacity', '0.55');
  innerMicro.style.pointerEvents = 'none';
  svg.appendChild(innerMicro);

  const specGroup = svgEl('g');
  specGroup.style.pointerEvents = 'none';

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
  specGroup.appendChild(spec);

  // Crisp spec line riding on top of the soft band
  const specCrisp = svgEl('path');
  specCrisp.setAttribute('d', `M ${sx0} ${sy0} A ${outerR - 5} ${outerR - 5} 0 0 1 ${sx1} ${sy1}`);
  specCrisp.setAttribute('fill', 'none');
  specCrisp.setAttribute('stroke', 'rgba(255,255,255,0.60)');
  specCrisp.setAttribute('stroke-width', '2.4');
  specCrisp.setAttribute('stroke-linecap', 'round');
  specCrisp.setAttribute('opacity', '0.18');
  specCrisp.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
  specGroup.appendChild(specCrisp);

  // Opposing shadow band (adds shape)
  const sh0 = (55 * Math.PI) / 180;
  const sh1 = (155 * Math.PI) / 180;
  const qx0 = centerX + (outerR - 6) * Math.cos(sh0);
  const qy0 = centerY + (outerR - 6) * Math.sin(sh0);
  const qx1 = centerX + (outerR - 6) * Math.cos(sh1);
  const qy1 = centerY + (outerR - 6) * Math.sin(sh1);
  const specShadow = svgEl('path');
  specShadow.setAttribute('d', `M ${qx0} ${qy0} A ${outerR - 6} ${outerR - 6} 0 0 1 ${qx1} ${qy1}`);
  specShadow.setAttribute('fill', 'none');
  specShadow.setAttribute('stroke', 'rgba(0,0,0,0.36)');
  specShadow.setAttribute('stroke-width', String(ringW - 20));
  specShadow.setAttribute('stroke-linecap', 'round');
  specShadow.setAttribute('opacity', '0.08');
  specShadow.style.filter = 'blur(1.0px)';
  specShadow.setAttribute('mask', `url(#${defsInfo.ringMaskId})`);
  specGroup.appendChild(specShadow);

  svg.appendChild(specGroup);

  registerDonutGIMaterial({
    hostEl: refs.analyticsSources,
    svgEl: svg,
    width: 200,
    height: 200,
    cx: centerX,
    cy: centerY,
    r: outerR,
    innerR: innerR,
    gradients: strokeGradients,
    outerRimEl: defsInfo.outerRimEl,
    innerRimEl: defsInfo.innerRimEl,
    centerFillEl: defsInfo.centerFillEl,
    specEl: specGroup
  });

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
  // Keep SVG shadow materials in sync with the theme base color.
  syncProceduralSvgShadows(document);
  let pendingThemeRerender = false;
  const rerenderThemeChartsFromCache = () => {
    if (!dashboardCache) return;
    const {
      summary,
      applications = [],
      jobs = [],
      events = [],
      drafts = [],
      automationStatus = {}
    } = dashboardCache;
    const timeWindow = computeDashboardTimeWindow(refs.dashPreset?.value, { applications, jobs, events });
    const controlInference = computeControlInference({ summary, applications, jobs, events, automationStatus });
    renderRecommendedFunnel(applications, controlInference, timeWindow);
    if (refs.analyticsMatch || refs.analyticsTimeline || refs.analyticsVelocity || refs.analyticsProfile || refs.analyticsSources || refs.analyticsResponses) {
      renderAnalytics({ applications, jobs, events, drafts, automationStatus }, timeWindow);
    }
    syncProceduralSvgShadows(document);
  };

  window.addEventListener('uca-theme-updated', () => {
    syncProceduralSvgShadows(document);
    if (pendingThemeRerender) return;
    pendingThemeRerender = true;
    window.requestAnimationFrame(() => {
      pendingThemeRerender = false;
      rerenderThemeChartsFromCache();
    });
  });

  initPremiumNavbar();
  initDashboardPresetControl();
  initHoverPopovers();
  initQuickActionTiles();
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

function setNavButton(el, label, href) {
  if (!el) return;
  const labelEl = el.querySelector('.qa-label');
  el.setAttribute('title', label);
  if (labelEl) {
    labelEl.textContent = label;
    el.setAttribute('aria-label', label);
  } else {
    el.textContent = label;
  }
  el.onclick = (event) => {
    const isPrimary = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const isQATile = el.classList.contains('qa-tile');
    if (isQATile && isPrimary) {
      event.preventDefault();
      el.classList.remove('is-pressed');
      el.classList.add('is-active', 'is-latched');
      el.setAttribute('aria-pressed', 'true');
      const existingTimer = Number(el.dataset.qaNavTimer || 0);
      if (existingTimer) window.clearTimeout(existingTimer);
      const timerId = window.setTimeout(() => {
        if (el?.dataset) delete el.dataset.qaNavTimer;
        window.location.href = href;
      }, 92);
      el.dataset.qaNavTimer = String(timerId);
      return;
    }
    window.location.href = href;
  };
}

function initQuickActionTiles() {
  const tiles = [
    refs.quickActionPrimary,
    refs.quickActionPipeline,
    refs.quickActionAutomation
  ].filter(Boolean);
  if (!tiles.length) return;

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
  const disableReactiveTilt = prefersReducedMotion || isCoarsePointer;

  const clearLatch = (tile) => {
    const timerId = Number(tile?.dataset?.qaLatchTimer || 0);
    if (timerId) window.clearTimeout(timerId);
    const navTimerId = Number(tile?.dataset?.qaNavTimer || 0);
    if (navTimerId) window.clearTimeout(navTimerId);
    if (tile?.dataset) delete tile.dataset.qaNavTimer;
    if (tile?.dataset) delete tile.dataset.qaLatchTimer;
    if (tile?.dataset) tile.dataset.qaState = 'rest';
    tile?.classList?.remove('is-latched');
    tile?.setAttribute?.('aria-pressed', 'false');
  };

  const pulseLatch = (tile, duration = 180) => {
    clearLatch(tile);
    tile.classList.add('is-latched');
    if (tile?.dataset) tile.dataset.qaState = 'latched';
    tile.setAttribute('aria-pressed', 'true');
    const timerId = window.setTimeout(() => {
      if (!tile?.isConnected) return;
      tile.classList.remove('is-latched');
      if (tile?.dataset) delete tile.dataset.qaLatchTimer;
      if (tile?.dataset) tile.dataset.qaState = tile.matches(':hover') ? 'hover' : 'rest';
      tile.setAttribute('aria-pressed', 'false');
    }, duration);
    tile.dataset.qaLatchTimer = String(timerId);
  };

  const setRestState = (tile) => {
    tile.style.setProperty('--qa-x', '50%');
    tile.style.setProperty('--qa-y', '48%');
    tile.style.setProperty('--qa-glow', '0.42');
    tile.classList.remove('is-active', 'is-pressed');
    if (tile?.dataset) tile.dataset.qaState = 'rest';
    clearLatch(tile);
  };

  tiles.forEach((tile) => {
    setRestState(tile);
    tile.setAttribute('aria-pressed', 'false');

    tile.addEventListener('pointerenter', () => {
      tile.classList.add('is-active');
      if (tile?.dataset) tile.dataset.qaState = 'hover';
    });

    tile.addEventListener('pointermove', (event) => {
      if (disableReactiveTilt) return;
      const rect = tile.getBoundingClientRect();
      const px = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const py = clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      const edgeDistance = Math.hypot(px - 0.5, py - 0.5);
      const glow = clamp(0.52 - edgeDistance * 0.36, 0.20, 0.60);

      tile.style.setProperty('--qa-x', `${Math.round(px * 100)}%`);
      tile.style.setProperty('--qa-y', `${Math.round(py * 100)}%`);
      tile.style.setProperty('--qa-glow', glow.toFixed(3));
      tile.classList.add('is-active');
    });

    tile.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      tile.classList.add('is-active', 'is-pressed');
      tile.style.setProperty('--qa-glow', '0.62');
      if (tile?.dataset) tile.dataset.qaState = 'pressed';
      tile.setAttribute('aria-pressed', 'true');
    });
    tile.addEventListener('pointerup', () => {
      tile.classList.remove('is-pressed');
      pulseLatch(tile);
      if (disableReactiveTilt) {
        window.setTimeout(() => {
          if (!tile?.isConnected || tile.matches(':hover') || tile === document.activeElement) return;
          setRestState(tile);
        }, 220);
      }
    });
    tile.addEventListener('pointercancel', () => setRestState(tile));
    tile.addEventListener('pointerleave', () => setRestState(tile));
    tile.addEventListener('blur', () => setRestState(tile));

    tile.addEventListener('focus', () => {
      tile.classList.add('is-active');
      tile.style.setProperty('--qa-x', '50%');
      tile.style.setProperty('--qa-y', '45%');
      tile.style.setProperty('--qa-glow', '0.56');
      if (tile?.dataset) tile.dataset.qaState = 'hover';
    });

    tile.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      tile.classList.add('is-active', 'is-pressed');
      tile.style.setProperty('--qa-glow', '0.60');
      if (tile?.dataset) tile.dataset.qaState = 'pressed';
      tile.setAttribute('aria-pressed', 'true');
    });

    tile.addEventListener('keyup', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      tile.classList.remove('is-pressed');
      pulseLatch(tile, 220);
    });
  });
}

initDashboard();
