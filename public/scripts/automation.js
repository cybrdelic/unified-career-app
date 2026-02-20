import {
    activateNav,
    bindGlobalRefresh,
    emptyState,
    fetchJson,
    formatDate,
    formatDateTime,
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
  status: document.querySelector('#automation-page-status'),
  metrics: document.querySelector('#automation-metrics'),
  liveProgress: document.querySelector('#automation-live-progress'),
  insights: document.querySelector('#automation-insights'),
  history: document.querySelector('#automation-history-list'),
  localQuickButton: document.querySelector('#automation-quick-btn'),
  localFullButton: document.querySelector('#automation-full-btn')
};

activateNav('automation');

function setButtonBusy(button, busy, idleText, busyText) {
  if (!button) return;
  button.disabled = busy;
  button.textContent = busy ? busyText : idleText;
}

async function runAutomation(profile, button, idleText) {
  try {
    setButtonBusy(button, true, idleText, 'Running...');
    await triggerAutomation(profile);
    await refresh();
  } catch (error) {
    alert(`Could not start ${profile} automation: ${error.message}`);
  } finally {
    setButtonBusy(button, false, idleText, 'Running...');
  }
}

function bindActions() {
  bindGlobalRefresh(refresh);
  refs.localQuickButton?.addEventListener('click', () => {
    runAutomation('quick', refs.localQuickButton, 'Run Quick');
  });
  refs.localFullButton?.addEventListener('click', () => {
    runAutomation('full', refs.localFullButton, 'Run Full');
  });
}

function createRunLink(runId, label = 'Open run report') {
  const link = document.createElement('a');
  link.className = 'text-link';
  link.href = `/automation-run.html?id=${runId}`;
  link.textContent = label;
  return link;
}

function renderStatus(summary, automationStatus) {
  const latestRun = automationStatus?.latestRun;
  const hasRunningRun =
    (automationStatus?.running && automationStatus?.activeRun) ||
    (latestRun?.status === 'running' && automationStatus?.activeProgress);
  refs.status.className = 'hero-subtitle';
  refs.status.classList.remove('status-danger', 'status-good');
  refs.status.innerHTML = '';

  const prefix =
    `${summary.applications ?? 0} applications, ${summary.jobs ?? 0} jobs, ${summary.upcomingEvents ?? 0} upcoming events.`;

  if (hasRunningRun) {
    const runId = automationStatus?.activeRun?.id || latestRun?.id;
    const activeProfile = getAutomationProfileLabel(
      automationStatus?.activeRun?.profile || latestRun?.profile
    );
    const progress = automationStatus.activeProgress;
    const stepLine = progress?.currentStepName
      ? `Step ${progress.currentStepIndex}/${progress.totalSteps}: ${progress.currentStepName}.`
      : 'Preparing run steps.';
    refs.status.textContent = `${prefix} ${activeProfile} run #${runId} is in progress. ${stepLine}`;
    refs.status.append(' ');
    refs.status.append(createRunLink(runId, 'Open live run'));
    return;
  }

  if (!latestRun) {
    refs.status.textContent = `${prefix} No automation runs yet.`;
    return;
  }

  const statusClass = getAutomationStatusClass(latestRun.status);
  if (statusClass) refs.status.classList.add(statusClass);
  const profileLabel = getAutomationProfileLabel(latestRun.profile);
  const statusLabel = getAutomationStatusLabel(latestRun.status).toLowerCase();
  refs.status.textContent = `${prefix} ${profileLabel} run #${latestRun.id} ${statusLabel} on ${formatDate(latestRun.started_at)}.`;
  refs.status.append(' ');
  refs.status.append(createRunLink(latestRun.id));
}

function renderLiveProgress(automationStatus) {
  if (!refs.liveProgress) return;
  const progress = automationStatus?.activeProgress;
  const runId = automationStatus?.activeRun?.id || automationStatus?.latestRun?.id;
  if (!progress || !progress.totalSteps) {
    refs.liveProgress.innerHTML = '';
    refs.liveProgress.style.display = 'none';
    return;
  }

  const doneSteps = Number(progress.completedSteps || 0) + Number(progress.failedSteps || 0) + Number(progress.skippedSteps || 0);
  const percent = Math.max(2, Math.min(100, Math.round((doneSteps / Number(progress.totalSteps || 1)) * 100)));
  const currentStepName = progress.currentStepName || 'initializing';
  refs.liveProgress.style.display = '';
  refs.liveProgress.innerHTML = `
    <div class="live-progress-row">
      <span>Run #${runId} in progress</span>
      <span>${doneSteps}/${progress.totalSteps} complete</span>
    </div>
    <div class="live-progress-bar"><span style="width:${percent}%"></span></div>
    <p class="live-progress-caption">Current step: ${currentStepName}</p>
  `;
}

function renderMetrics(summary, history) {
  refs.metrics.innerHTML = '';

  const completed = history.filter((run) => run.status === 'completed').length;
  const failed = history.filter((run) => run.status === 'failed').length;

  const cards = [
    ['Applications', summary.applications ?? 0],
    ['Jobs', summary.jobs ?? 0],
    ['Runs (shown)', history.length],
    ['Completed', completed],
    ['Failed', failed]
  ];

  for (const [label, value] of cards) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<span class="stat-label">${label}</span><span class="stat-value">${value}</span>`;
    refs.metrics.appendChild(card);
  }
}

function renderInsights(automationStatus, history) {
  const failed = history.filter((run) => run.status === 'failed').length;
  const completed = history.filter((run) => run.status === 'completed').length;
  const running = history.filter((run) => run.status === 'running').length;
  const reliability = history.length === 0 ? 0 : Math.round((completed / history.length) * 100);
  const latest = automationStatus?.latestRun;
  const lastDurations = history
    .slice(0, 6)
    .map((run) => {
      const t = formatDuration(run.started_at, run.completed_at);
      return t === '-' ? null : t;
    })
    .filter(Boolean);

  const insights = [
    {
      title: 'Reliability Rate',
      detail: `${completed} completed, ${failed} failed, ${running} running in visible history.`,
      tone: reliability >= 80 ? 'good' : reliability >= 60 ? 'accent' : 'danger',
      tag: `${reliability}% success`
    },
    {
      title: 'Run Cadence',
      detail: lastDurations.length
        ? `Recent durations: ${lastDurations.join(', ')}.`
        : 'Not enough completed runs for duration trend yet.',
      tone: 'neutral',
      tag: `${history.length} runs tracked`
    },
    {
      title: 'Current Risk',
      detail:
        latest?.status === 'failed'
          ? `Latest run #${latest.id} failed and requires remediation before next full run.`
          : latest?.status === 'running'
            ? `Run #${latest.id} is currently executing.`
            : 'No active failure signal detected.',
      tone: latest?.status === 'failed' ? 'danger' : latest?.status === 'running' ? 'accent' : 'good',
      tag: latest ? String(latest.status || 'unknown') : 'idle'
    },
    {
      title: 'Workflow Recommendation',
      detail:
        latest?.status === 'failed'
          ? 'Open failed report, isolate failing step, then re-run full profile.'
          : 'Use quick sync for incremental updates and full runs for deeper refresh cycles.',
      tone: latest?.status === 'failed' ? 'warn' : 'good',
      tag: latest?.status === 'failed' ? 'recover now' : 'stable'
    }
  ];

  renderInsightList(refs.insights, insights);
}

function getFailureReason(run) {
  if (run.status !== 'failed') return '';
  if (Array.isArray(run.steps)) {
    const failedStep = run.steps.find((step) => step.status === 'failed');
    if (failedStep?.step_name) {
      return `Failed step: ${failedStep.step_name}.`;
    }
  }
  if (run.error) {
    return `Error: ${String(run.error).slice(0, 220)}`;
  }
  return 'Run failed before finishing all steps.';
}

function renderHistory(historyPayload) {
  refs.history.innerHTML = '';
  const history = historyPayload || [];
  if (!history.length) {
    refs.history.appendChild(emptyState('No automation history yet.'));
    return;
  }

  for (const run of history.slice(0, 20)) {
    const { completedSteps, failedSteps, skippedSteps } = getAutomationCounts(run);
    const profile = String(run.profile || 'quick').toLowerCase();
    const status = String(run.status || 'unknown').toLowerCase();
    const durationText = formatDuration(run.started_at, run.completed_at);
    const timelineText = run.completed_at
      ? `Started ${formatDateTime(run.started_at)}. Finished ${formatDateTime(run.completed_at)} in ${durationText}.`
      : `Started ${formatDateTime(run.started_at)}. Still running.`;

    const failureReason = getFailureReason(run);
    const failureLine = failureReason ? `<p class="item-meta">${failureReason}</p>` : '';

    const li = document.createElement('li');
    li.className = 'card-item';
    li.innerHTML = `
      <a class="card-item-link" href="/automation-run.html?id=${run.id}">
        <p class="item-title">Run #${run.id} - ${profile} - ${status}</p>
        <p class="item-meta">${timelineText}</p>
        <p class="item-meta">Completed ${completedSteps}, failed ${failedSteps}, skipped ${skippedSteps}</p>
        ${failureLine}
      </a>
    `;
    refs.history.appendChild(li);
  }
}

async function refresh() {
  try {
    const [summary, automationStatus, history] = await Promise.all([
      fetchJson('/api/summary'),
      fetchJson('/api/automation/status'),
      fetchJson('/api/automation/history?limit=30')
    ]);

    renderStatus(summary, automationStatus);
    renderLiveProgress(automationStatus);
    renderMetrics(summary, history);
    renderInsights(automationStatus, history);
    renderHistory(history);
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Automation refresh failed: ${error.message}`;
  }
}

bindActions();
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
