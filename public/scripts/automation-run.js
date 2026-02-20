import {
    activateNav,
    bindGlobalRefresh,
    emptyState,
    fetchJson,
    formatDateTime,
    formatDuration,
    getAutomationCounts,
    getAutomationProfileLabel,
    getAutomationStatusClass,
    getAutomationStatusLabel,
    initPremiumNavbar,
    parseJson,
    startAutoRefresh
} from './shared.js';

const refs = {
  headlineStatus: document.querySelector('#automation-run-headline-status'),
  title: document.querySelector('#automation-run-title'),
  subtitle: document.querySelector('#automation-run-subtitle'),
  tags: document.querySelector('#automation-run-tags'),
  error: document.querySelector('#automation-run-error'),
  steps: document.querySelector('#automation-run-steps'),
  raw: document.querySelector('#automation-run-raw')
};

activateNav('automation');

function getRunIdFromUrl() {
  const search = new URLSearchParams(window.location.search);
  const runId = Number(search.get('id'));
  if (!Number.isFinite(runId) || runId < 1) return null;
  return runId;
}

function bindActions() {
  bindGlobalRefresh(refresh);
}

function renderTags(run) {
  refs.tags.innerHTML = '';
  const counts = getAutomationCounts(run);
  const statusLabel = getAutomationStatusLabel(run.status);

  const rows = [
    { text: statusLabel, className: run.status === 'failed' ? 'tag bad' : run.status === 'completed' ? 'tag good' : 'tag' },
    { text: `${counts.completedSteps} completed`, className: 'tag' },
    { text: `${counts.failedSteps} failed`, className: 'tag' },
    { text: `${counts.skippedSteps} skipped`, className: 'tag' },
    { text: `Duration ${formatDuration(run.started_at, run.completed_at)}`, className: 'tag' }
  ];

  for (const row of rows) {
    const node = document.createElement('span');
    node.className = row.className;
    node.textContent = row.text;
    refs.tags.appendChild(node);
  }
}

function renderRunSummary(run) {
  const profileLabel = getAutomationProfileLabel(run.profile);
  const statusLabel = getAutomationStatusLabel(run.status).toLowerCase();
  const duration = formatDuration(run.started_at, run.completed_at);
  const headlineTone = getAutomationStatusClass(run.status);

  refs.headlineStatus.className = 'hero-subtitle';
  if (headlineTone) refs.headlineStatus.classList.add(headlineTone);
  refs.headlineStatus.textContent = `${profileLabel} run #${run.id} ${statusLabel} on ${formatDateTime(run.started_at)}.`;

  refs.title.textContent = `${profileLabel} Run #${run.id}`;
  refs.subtitle.textContent = run.completed_at
    ? `Started ${formatDateTime(run.started_at)}. Finished ${formatDateTime(run.completed_at)}. Duration ${duration}.`
    : `Started ${formatDateTime(run.started_at)}. Run is still active.`;

  if (run.error) {
    refs.error.style.display = '';
    refs.error.textContent = `Error: ${run.error}`;
  } else {
    refs.error.style.display = 'none';
    refs.error.textContent = '';
  }

  renderTags(run);
}

function createStepCard(step, index) {
  const li = document.createElement('li');
  li.className = 'card-item';

  const title = document.createElement('p');
  title.className = 'item-title';
  title.textContent = `Step ${index + 1}: ${step.step_name}`;
  li.appendChild(title);

  const statusLabel = getAutomationStatusLabel(step.status);
  const duration = formatDuration(step.started_at, step.completed_at);
  const meta = document.createElement('p');
  meta.className = 'item-meta';
  meta.textContent = `Status ${statusLabel}. Started ${formatDateTime(step.started_at)}. ${step.completed_at ? `Finished ${formatDateTime(step.completed_at)}.` : 'Still running.'} Duration ${duration}.`;
  li.appendChild(meta);

  const tags = document.createElement('div');
  tags.className = 'item-tags';
  const statusTag = document.createElement('span');
  statusTag.className = step.status === 'failed' ? 'tag bad' : step.status === 'completed' ? 'tag good' : 'tag';
  statusTag.textContent = statusLabel;
  tags.appendChild(statusTag);
  li.appendChild(tags);

  const output = String(step.output || '').trim();
  if (output) {
    const details = document.createElement('details');
    details.className = 'run-step-details';

    const summary = document.createElement('summary');
    summary.className = 'run-step-summary';
    summary.textContent = 'View step output';
    details.appendChild(summary);

    const block = document.createElement('pre');
    block.className = 'code-block run-step-output';
    block.textContent = output;
    details.appendChild(block);

    li.appendChild(details);
  }

  return li;
}

function renderSteps(run) {
  refs.steps.innerHTML = '';
  const steps = Array.isArray(run.steps) ? run.steps : [];

  if (!steps.length) {
    refs.steps.appendChild(emptyState('No step records found for this run.'));
    return;
  }

  for (const [index, step] of steps.entries()) {
    refs.steps.appendChild(createStepCard(step, index));
  }
}

function renderRaw(run) {
  const payload = {
    ...run,
    summary: parseJson(run.summary_json, {}) || {}
  };
  refs.raw.textContent = JSON.stringify(payload, null, 2);
}

function showError(message) {
  refs.headlineStatus.className = 'hero-subtitle status-danger';
  refs.headlineStatus.textContent = message;
  refs.title.textContent = 'Automation Run Detail';
  refs.subtitle.textContent = 'Could not load this run.';
  refs.tags.innerHTML = '';
  refs.error.style.display = '';
  refs.error.textContent = message;
  refs.steps.innerHTML = '';
  refs.steps.appendChild(emptyState('Run detail is unavailable right now.'));
  refs.raw.textContent = '';
}

async function refresh() {
  const runId = getRunIdFromUrl();
  if (!runId) {
    showError('Missing or invalid run id in URL.');
    return;
  }

  try {
    const run = await fetchJson(`/api/automation/runs/${runId}`);
    renderRunSummary(run);
    renderSteps(run);
    renderRaw(run);
  } catch (error) {
    showError(`Could not load automation run #${runId}: ${error.message}`);
  }
}

bindActions();
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
