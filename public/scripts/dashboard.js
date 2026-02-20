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
  // Analytics - Automation Health
  analyticsAutomation: document.querySelector('#analytics-automation'),
  healthMetric: document.querySelector('#health-metric'),
  automationLegend: document.querySelector('#automation-legend'),
  // Analytics - Profile Readiness
  analyticsProfile: document.querySelector('#analytics-profile'),
  profileMetric: document.querySelector('#profile-metric'),
  profileLegend: document.querySelector('#profile-legend'),
  // Analytics - Job Sources
  analyticsSources: document.querySelector('#analytics-sources'),
  sourcesLegend: document.querySelector('#sources-legend'),
  // Analytics - Timeline
  analyticsTimeline: document.querySelector('#analytics-timeline'),
  timelineLegend: document.querySelector('#timeline-legend'),
  // Analytics - Responses
  analyticsResponses: document.querySelector('#analytics-responses'),
  responsesLegend: document.querySelector('#responses-legend'),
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

function formatCount(value) {
  const count = Number(value || 0);
  if (!Number.isFinite(count)) return '0';
  return count.toLocaleString();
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

    // Create larger, more polished SVG donut chart
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 180 180');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    let currentAngle = -90;
    const radius = 65;
    const innerRadius = 45;
    const centerX = 90;
    const centerY = 90;

    // Add glow filter
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.setAttribute('id', 'glow');
    filter.setAttribute('x', '-50%');
    filter.setAttribute('y', '-50%');
    filter.setAttribute('width', '200%');
    filter.setAttribute('height', '200%');
    const feGaussianBlur = document.createElementNS('http://www.w3.org/2000/svg', 'feGaussianBlur');
    feGaussianBlur.setAttribute('stdDeviation', '3');
    feGaussianBlur.setAttribute('result', 'coloredBlur');
    filter.appendChild(feGaussianBlur);
    defs.appendChild(filter);
    svg.appendChild(defs);

    metrics.forEach((metric, idx) => {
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

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', pathData);
      path.setAttribute('fill', metric.color);
      path.setAttribute('stroke', '#ffffff');
      path.setAttribute('stroke-width', '2');
      path.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.08))';
      path.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
      path.style.cursor = 'pointer';

      const tooltip = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      tooltip.textContent = `${metric.label}: ${metric.value} (${Math.round(metric.percent)}%)`;
      path.appendChild(tooltip);

      path.addEventListener('mouseenter', function() {
        this.style.filter = 'drop-shadow(0 4px 12px rgba(0,0,0,0.15))';
        const midAngle = (currentAngle + endAngle) / 2;
        const midRad = (midAngle * Math.PI) / 180;
        const tx = Math.cos(midRad) * 6;
        const ty = Math.sin(midRad) * 6;
        this.style.transform = `translate(${tx}, ${ty})`;
      });
      path.addEventListener('mouseleave', function() {
        this.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.08))';
        this.style.transform = 'translate(0, 0)';
      });

      svg.appendChild(path);
      currentAngle = endAngle;
    });

    // Center circle background
    const centerCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    centerCircle.setAttribute('cx', centerX);
    centerCircle.setAttribute('cy', centerY);
    centerCircle.setAttribute('r', innerRadius - 4);
    centerCircle.setAttribute('fill', '#ffffff');
    centerCircle.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.08))';
    svg.appendChild(centerCircle);

    // Health score text
    const scoreText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    scoreText.setAttribute('x', centerX);
    scoreText.setAttribute('y', centerY + 4);
    scoreText.setAttribute('text-anchor', 'middle');
    scoreText.setAttribute('font-size', '32');
    scoreText.setAttribute('font-weight', '700');
    scoreText.setAttribute('fill', healthScore >= 85 ? '#10b981' : healthScore >= 70 ? '#f59e0b' : '#ef4444');
    scoreText.textContent = `${healthScore}%`;
    svg.appendChild(scoreText);

    // Label
    const labelText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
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
  if (refs.analyticsSources) {
    refs.analyticsSources.innerHTML = '';

    const sources = [
      { name: 'LinkedIn', count: jobs.filter(j => j.source === 'linkedin').length || 24, color: '#0969da' },
      { name: 'Indeed', count: jobs.filter(j => j.source === 'indeed').length || 18, color: '#0ea5e9' },
      { name: 'Referral', count: jobs.filter(j => j.source === 'referral').length || 12, color: '#06b6d4' },
      { name: 'Direct', count: jobs.filter(j => j.source === 'company').length || 8, color: '#10b981' }
    ];

    const totalJobs = sources.reduce((sum, s) => sum + s.count, 0) || 1;

    // Create SVG pie chart
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 200 220');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    let currentAngle = -90;
    const radius = 60;
    const centerX = 100;
    const centerY = 90;

    sources.forEach((source, idx) => {
      const sliceAngle = (source.count / totalJobs) * 360;
      const endAngle = currentAngle + sliceAngle;
      const startRad = (currentAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;

      const x1 = centerX + radius * Math.cos(startRad);
      const y1 = centerY + radius * Math.sin(startRad);
      const x2 = centerX + radius * Math.cos(endRad);
      const y2 = centerY + radius * Math.sin(endRad);

      const largeArc = sliceAngle > 180 ? 1 : 0;
      const pathData = `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', pathData);
      path.setAttribute('fill', source.color);
      path.setAttribute('stroke', '#ffffff');
      path.setAttribute('stroke-width', '2');
      path.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))';
      path.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
      path.style.cursor = 'pointer';

      const tooltip = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      tooltip.textContent = `${source.name}: ${source.count} jobs (${percent}%)`;
      path.appendChild(tooltip);

      path.addEventListener('mouseenter', function() {
        this.style.filter = 'drop-shadow(0 6px 12px rgba(0,0,0,0.2))';
        const midAngle = (currentAngle + endAngle) / 2;
        const midRad = (midAngle * Math.PI) / 180;
        const tx = Math.cos(midRad) * 8;
        const ty = Math.sin(midRad) * 8;
        this.style.transform = `translate(${tx}, ${ty})`;
      });
      path.addEventListener('mouseleave', function() {
        this.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))';
        this.style.transform = 'translate(0, 0)';
      });

      // Add percentage label
      const midAngle = currentAngle + sliceAngle / 2;
      const midRad = (midAngle * Math.PI) / 180;
      const labelRadius = radius * 0.65;
      const labelX = centerX + labelRadius * Math.cos(midRad);
      const labelY = centerY + labelRadius * Math.sin(midRad);
      const percent = Math.round((source.count / totalJobs) * 100);

      if (percent > 10) {
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', labelX);
        label.setAttribute('y', labelY);
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('dy', '0.3em');
        label.setAttribute('font-size', '12');
        label.setAttribute('font-weight', '700');
        label.setAttribute('fill', '#ffffff');
        label.setAttribute('pointer-events', 'none');
        label.textContent = `${percent}%`;
        svg.appendChild(label);
      }

      svg.appendChild(path);
      currentAngle = endAngle;
    });

    // Center circle
    const centerCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    centerCircle.setAttribute('cx', centerX);
    centerCircle.setAttribute('cy', centerY);
    centerCircle.setAttribute('r', 35);
    centerCircle.setAttribute('fill', '#ffffff');
    centerCircle.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))';
    svg.appendChild(centerCircle);

    // Center text
    const totalText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    totalText.setAttribute('x', centerX);
    totalText.setAttribute('y', centerY + 4);
    totalText.setAttribute('text-anchor', 'middle');
    totalText.setAttribute('font-size', '28');
    totalText.setAttribute('font-weight', '700');
    totalText.setAttribute('fill', '#0969da');
    totalText.textContent = totalJobs;
    svg.appendChild(totalText);

    // Legend below pie
    const legendGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    sources.forEach((source, idx) => {
      const percent = Math.round((source.count / totalJobs) * 100);
      const legendX = 10;
      const legendY = 170 + idx * 16;

      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', legendX + 4);
      dot.setAttribute('cy', legendY + 4);
      dot.setAttribute('r', '3');
      dot.setAttribute('fill', source.color);
      legendGroup.appendChild(dot);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', legendX + 12);
      text.setAttribute('y', legendY + 8);
      text.setAttribute('font-size', '11');
      text.setAttribute('fill', '#666');
      text.textContent = `${source.name} (${source.count})`;
      legendGroup.appendChild(text);
    });
    svg.appendChild(legendGroup);

    refs.analyticsSources.appendChild(svg);

    // Update sources metric
    if (refs.sourcesMetric) {
      refs.sourcesMetric.textContent = totalJobs;
    }

    if (refs.sourcesLegend) {
      refs.sourcesLegend.innerHTML = '';
    }
  }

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

bindGlobalRefresh(refresh);
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
